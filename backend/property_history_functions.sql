
CREATE PROCEDURE sp_GetPropertyHistory
    @property_id INT
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM PROPERTY WHERE property_id = @property_id)
    BEGIN
        SELECT 'error' AS status,
               'No property found with ID ' + CAST(@property_id AS VARCHAR(10)) AS message;
        RETURN;
    END;
    SELECT
        pr.property_id,
        pr.type,
        pr.status,
        pr.area,
        pr.price,
        pr.description,
        a.street_address,
        a.ward_district,
        a.city_province,
        (
            SELECT COUNT(*) FROM CONTRACT c
            WHERE c.property_id = pr.property_id
        )                               AS total_contracts,
        (
            SELECT COUNT(*) FROM PROP_OWN po
            WHERE po.property_id = pr.property_id
        )                               AS total_owners,
        (
            SELECT COUNT(*) FROM VIEWING v
            WHERE v.property_id = pr.property_id
        )                               AS total_viewings
    FROM PROPERTY pr
    JOIN ADDRESS  a ON pr.address_id = a.address_id
    WHERE pr.property_id = @property_id;
    SELECT
        ROW_NUMBER() OVER (ORDER BY po.start_date ASC)
                                        AS ownership_sequence,
        p.person_id,
        p.name                          AS owner_name,
        po.start_date                   AS owned_from,
        po.end_date                     AS owned_until,
        CASE
            WHEN po.end_date IS NULL THEN 'Current Owner'
            ELSE                         'Previous Owner'
        END                             AS ownership_status,
        DATEDIFF(DAY,
            po.start_date,
            ISNULL(po.end_date, GETDATE())
        )                               AS days_owned,
        STUFF((
            SELECT ', ' + em.email_address
            FROM EMAIL em
            WHERE em.person_id = p.person_id
            FOR XML PATH(''), TYPE
        ).value('.','NVARCHAR(MAX)'), 1, 2, '')  AS owner_email,
        STUFF((
            SELECT ', ' + pn.country_code + ' ' + CAST(pn.phone_number AS VARCHAR)
            FROM PHONE_NUM pn
            WHERE pn.person_id = p.person_id
            FOR XML PATH(''), TYPE
        ).value('.','NVARCHAR(MAX)'), 1, 2, '')  AS owner_phone
    FROM PROP_OWN po
    JOIN PERSON   p ON po.person_id = p.person_id
    WHERE po.property_id = @property_id
    ORDER BY po.start_date ASC;
    SELECT
        ROW_NUMBER() OVER (ORDER BY c.start_date ASC)
                                        AS contract_sequence,
        c.contract_id,
        c.contract_type,
        c.start_date                    AS contract_start,
        c.end_date                      AS contract_end,
        DATEDIFF(DAY, c.start_date, c.end_date)
                                        AS contract_duration_days,
        owner_p.name                    AS owner_at_time,
        po.start_date                   AS owner_held_from,
        po.end_date                     AS owner_held_until,
        buyer_p.name                    AS buyer_name,
        buyer_p.person_id               AS buyer_id,
        cu.max_budget                   AS buyer_max_budget,
        agent_p.name                    AS agent_name,
        ag.years_experience             AS agent_experience,
        ag.rating                       AS agent_rating,
        (
            SELECT COUNT(*) FROM PAYMENT pay
            WHERE pay.contract_id = c.contract_id
        )                               AS number_of_payments,
        (
            SELECT ISNULL(SUM(pay.amount), 0) FROM PAYMENT pay
            WHERE pay.contract_id = c.contract_id
        )                               AS total_amount_paid
    FROM CONTRACT  c
    JOIN CUSTOMER  cu      ON c.customer_id  = cu.person_id
    JOIN PERSON    buyer_p ON cu.person_id   = buyer_p.person_id
    JOIN AGENT     ag      ON c.agent_id     = ag.person_id
    JOIN PERSON    agent_p ON ag.person_id   = agent_p.person_id
    LEFT JOIN PROP_OWN po  ON  po.property_id = c.property_id
                           AND po.start_date  <= c.start_date
                           AND (po.end_date   >= c.start_date OR po.end_date IS NULL)
    LEFT JOIN PERSON owner_p ON po.person_id  = owner_p.person_id
    WHERE c.property_id = @property_id
    ORDER BY c.start_date ASC;
    SELECT
        c.contract_id,
        c.contract_type,
        buyer_p.name                    AS buyer_name,
        pay.payment_id,
        pay.amount,
        pay.payment_date,
        pay.payment_method,
        SUM(pay.amount) OVER (
            PARTITION BY c.contract_id
            ORDER BY pay.payment_date
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        )                               AS running_total_per_contract,
        SUM(pay.amount) OVER (
            PARTITION BY c.contract_id
        )                               AS contract_total
    FROM CONTRACT  c
    JOIN PAYMENT   pay     ON c.contract_id  = pay.contract_id
    JOIN CUSTOMER  cu      ON c.customer_id  = cu.person_id
    JOIN PERSON    buyer_p ON cu.person_id   = buyer_p.person_id
    WHERE c.property_id = @property_id
    ORDER BY c.start_date ASC, pay.payment_date ASC;
    SELECT
        v.viewing_id,
        v.view_date,
        v.viewing_status,
        v.feedback,
        visitor_p.name                  AS visitor_name,
        cu.max_budget                   AS visitor_budget,
        agent_p.name                    AS agent_name,
        CASE
            WHEN EXISTS (
                SELECT 1 FROM CONTRACT c
                WHERE c.property_id  = v.property_id
                AND   c.customer_id  = v.customer_id
                AND   c.start_date  >= v.view_date
            )
            THEN 'Yes' ELSE 'No'
        END                             AS led_to_contract
    FROM VIEWING   v
    JOIN CUSTOMER  cu        ON v.customer_id = cu.person_id
    JOIN PERSON    visitor_p ON cu.person_id  = visitor_p.person_id
    JOIN AGENT     ag        ON v.agent_id    = ag.person_id
    JOIN PERSON    agent_p   ON ag.person_id  = agent_p.person_id
    WHERE v.property_id = @property_id
    ORDER BY v.view_date ASC;
END;
GO
CREATE PROCEDURE sp_GetAllPropertyHistorySummary
    @sortBy    VARCHAR(10) = 'contracts',
    @direction VARCHAR(4)  = 'DESC',
    @status    VARCHAR(10) = 'all'
AS
BEGIN
    SET NOCOUNT ON;
    IF @direction NOT IN ('ASC','DESC')   SET @direction = 'DESC';
    IF @sortBy    NOT IN ('price','contracts','owners','viewings') SET @sortBy = 'contracts';
    IF @status    NOT IN ('available','sold','rented','all')       SET @status  = 'all';
    SELECT
        pr.property_id,
        pr.type,
        pr.status,
        pr.area,
        pr.price,
        a.street_address,
        a.ward_district,
        a.city_province,
        curr_owner.name                 AS current_owner,
        first_owner.name                AS first_owner,
        first_po.start_date             AS first_owned_date,
        (SELECT COUNT(DISTINCT po2.person_id)
         FROM PROP_OWN po2
         WHERE po2.property_id = pr.property_id)   AS total_owners,
        (SELECT COUNT(*)
         FROM CONTRACT c
         WHERE c.property_id = pr.property_id)     AS total_contracts,
        (SELECT COUNT(*)
         FROM VIEWING v
         WHERE v.property_id = pr.property_id)     AS total_viewings,
        (SELECT ISNULL(SUM(pay.amount),0)
         FROM CONTRACT c
         JOIN PAYMENT pay ON c.contract_id = pay.contract_id
         WHERE c.property_id = pr.property_id)     AS total_revenue,
        latest_c.contract_type          AS latest_contract_type,
        latest_c.start_date             AS latest_contract_date,
        latest_buyer.name               AS latest_buyer
    FROM PROPERTY pr
    JOIN ADDRESS  a ON pr.address_id = a.address_id
    LEFT JOIN PROP_OWN   curr_po    ON  curr_po.property_id = pr.property_id
                                    AND curr_po.end_date IS NULL
    LEFT JOIN PERSON     curr_owner ON  curr_po.person_id   = curr_owner.person_id
    LEFT JOIN PROP_OWN   first_po   ON  first_po.property_id = pr.property_id
                                    AND first_po.start_date  = (
                                        SELECT MIN(po3.start_date)
                                        FROM PROP_OWN po3
                                        WHERE po3.property_id = pr.property_id
                                    )
    LEFT JOIN PERSON     first_owner ON first_po.person_id  = first_owner.person_id
    LEFT JOIN CONTRACT   latest_c   ON  latest_c.contract_id = (
                                        SELECT TOP 1 contract_id
                                        FROM CONTRACT
                                        WHERE property_id = pr.property_id
                                        ORDER BY start_date DESC
                                    )
    LEFT JOIN CUSTOMER   latest_cu  ON  latest_c.customer_id = latest_cu.person_id
    LEFT JOIN PERSON     latest_buyer ON latest_cu.person_id = latest_buyer.person_id
    WHERE (@status = 'all' OR pr.status = @status)
    ORDER BY
        CASE WHEN @direction='ASC'  AND @sortBy='price'     THEN pr.price END ASC,
        CASE WHEN @direction='DESC' AND @sortBy='price'     THEN pr.price END DESC,
        CASE WHEN @direction='ASC'  AND @sortBy='contracts'
             THEN (SELECT COUNT(*) FROM CONTRACT c WHERE c.property_id=pr.property_id) END ASC,
        CASE WHEN @direction='DESC' AND @sortBy='contracts'
             THEN (SELECT COUNT(*) FROM CONTRACT c WHERE c.property_id=pr.property_id) END DESC,
        CASE WHEN @direction='ASC'  AND @sortBy='owners'
             THEN (SELECT COUNT(DISTINCT po2.person_id) FROM PROP_OWN po2 WHERE po2.property_id=pr.property_id) END ASC,
        CASE WHEN @direction='DESC' AND @sortBy='owners'
             THEN (SELECT COUNT(DISTINCT po2.person_id) FROM PROP_OWN po2 WHERE po2.property_id=pr.property_id) END DESC,
        CASE WHEN @direction='ASC'  AND @sortBy='viewings'
             THEN (SELECT COUNT(*) FROM VIEWING v WHERE v.property_id=pr.property_id) END ASC,
        CASE WHEN @direction='DESC' AND @sortBy='viewings'
             THEN (SELECT COUNT(*) FROM VIEWING v WHERE v.property_id=pr.property_id) END DESC;
END;
GO
CREATE PROCEDURE sp_GetPropertyHistoryByOwner
    @owner_name VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (
        SELECT 1 FROM PERSON p
        JOIN PROP_OWN po ON p.person_id = po.person_id
        WHERE p.name LIKE '%' + @owner_name + '%'
    )
    BEGIN
        SELECT 'error' AS status,
               'No ownership records found for: ' + @owner_name AS message;
        RETURN;
    END;
    SELECT
        p.person_id,
        p.name                          AS owner_name,
        pr.property_id,
        pr.type,
        pr.status,
        pr.area,
        pr.price,
        a.street_address,
        a.ward_district,
        a.city_province,
        po.start_date                   AS owned_from,
        po.end_date                     AS owned_until,
        CASE
            WHEN po.end_date IS NULL THEN 'Current Owner'
            ELSE                         'Previous Owner'
        END                             AS ownership_status,
        DATEDIFF(DAY,
            po.start_date,
            ISNULL(po.end_date, GETDATE())
        )                               AS days_owned
    FROM PERSON    p
    JOIN PROP_OWN  po  ON p.person_id    = po.person_id
    JOIN PROPERTY  pr  ON po.property_id = pr.property_id
    JOIN ADDRESS   a   ON pr.address_id  = a.address_id
    WHERE p.name LIKE '%' + @owner_name + '%'
    ORDER BY po.start_date ASC;
    SELECT
        p.name                          AS owner_name,
        c.contract_id,
        c.contract_type,
        pr.property_id,
        pr.type                         AS property_type,
        c.start_date                    AS contract_start,
        c.end_date                      AS contract_end,
        buyer_p.name                    AS buyer_name,
        agent_p.name                    AS agent_name,
        (
            SELECT ISNULL(SUM(pay.amount),0)
            FROM PAYMENT pay
            WHERE pay.contract_id = c.contract_id
        )                               AS total_paid
    FROM PERSON    p
    JOIN PROP_OWN  po      ON  p.person_id    = po.person_id
    JOIN CONTRACT  c       ON  c.property_id  = po.property_id
                           AND c.start_date  >= po.start_date
                           AND (c.start_date <= po.end_date OR po.end_date IS NULL)
    JOIN PROPERTY  pr      ON  c.property_id  = pr.property_id
    JOIN CUSTOMER  cu      ON  c.customer_id  = cu.person_id
    JOIN PERSON    buyer_p ON  cu.person_id   = buyer_p.person_id
    JOIN AGENT     ag      ON  c.agent_id     = ag.person_id
    JOIN PERSON    agent_p ON  ag.person_id   = agent_p.person_id
    WHERE p.name LIKE '%' + @owner_name + '%'
    ORDER BY c.start_date ASC;
END;
GO
CREATE PROCEDURE sp_GetPropertyHistoryByBuyer
    @buyer_name VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (
        SELECT 1 FROM PERSON p
        JOIN CUSTOMER cu ON p.person_id  = cu.person_id
        JOIN CONTRACT c  ON cu.person_id = c.customer_id
        WHERE p.name LIKE '%' + @buyer_name + '%'
    )
    BEGIN
        SELECT 'error' AS status,
               'No contract records found for buyer: ' + @buyer_name AS message;
        RETURN;
    END;
    SELECT
        buyer_p.name                    AS buyer_name,
        cu.max_budget,
        c.contract_id,
        c.contract_type,
        c.start_date                    AS contract_start,
        c.end_date                      AS contract_end,
        pr.property_id,
        pr.type                         AS property_type,
        pr.status                       AS property_status,
        pr.area,
        pr.price                        AS listed_price,
        a.street_address,
        a.ward_district,
        a.city_province,
        owner_p.name                    AS owner_at_time,
        agent_p.name                    AS agent_name,
        (
            SELECT ISNULL(SUM(pay.amount),0)
            FROM PAYMENT pay
            WHERE pay.contract_id = c.contract_id
        )                               AS total_paid,
        (
            SELECT COUNT(*)
            FROM PAYMENT pay
            WHERE pay.contract_id = c.contract_id
        )                               AS number_of_payments
    FROM CONTRACT  c
    JOIN CUSTOMER  cu       ON c.customer_id  = cu.person_id
    JOIN PERSON    buyer_p  ON cu.person_id   = buyer_p.person_id
    JOIN PROPERTY  pr       ON c.property_id  = pr.property_id
    JOIN ADDRESS   a        ON pr.address_id  = a.address_id
    JOIN AGENT     ag       ON c.agent_id     = ag.person_id
    JOIN PERSON    agent_p  ON ag.person_id   = agent_p.person_id
    LEFT JOIN PROP_OWN po   ON  po.property_id = c.property_id
                            AND po.start_date  <= c.start_date
                            AND (po.end_date   >= c.start_date OR po.end_date IS NULL)
    LEFT JOIN PERSON owner_p ON po.person_id  = owner_p.person_id
    WHERE buyer_p.name LIKE '%' + @buyer_name + '%'
    ORDER BY c.start_date ASC;
END;
GO
CREATE PROCEDURE sp_GetPropertyHistoryBy
    @searchBy   VARCHAR(10),
    @propertyId INT          = NULL,
    @name       VARCHAR(255) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF @searchBy NOT IN ('id', 'owner', 'buyer')
    BEGIN
        SELECT 'error' AS status,
               'Invalid searchBy value. Use: id, owner, or buyer.' AS message;
        RETURN;
    END;
    IF @searchBy = 'id'
    BEGIN
        IF @propertyId IS NULL
        BEGIN
            SELECT 'error' AS status, 'Property ID is required.' AS message;
            RETURN;
        END;
        EXEC sp_GetPropertyHistory @propertyId;
    END
    ELSE IF @searchBy = 'owner'
    BEGIN
        IF @name IS NULL OR LEN(LTRIM(RTRIM(@name))) = 0
        BEGIN
            SELECT 'error' AS status, 'Owner name is required.' AS message;
            RETURN;
        END;
        EXEC sp_GetPropertyHistoryByOwner @name;
    END
    ELSE IF @searchBy = 'buyer'
    BEGIN
        IF @name IS NULL OR LEN(LTRIM(RTRIM(@name))) = 0
        BEGIN
            SELECT 'error' AS status, 'Buyer name is required.' AS message;
            RETURN;
        END;
        EXEC sp_GetPropertyHistoryByBuyer @name;
    END;
END;
GO
