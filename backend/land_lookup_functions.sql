
CREATE PROCEDURE sp_GetLandDetail
    @property_id INT
AS
BEGIN

    IF NOT EXISTS (
        SELECT 1 FROM PROPERTY
        WHERE property_id = @property_id
        AND   type        = 'land'
    )
    BEGIN
        PRINT 'Error: No land property found with ID ' + CAST(@property_id AS VARCHAR(10));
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
        a.city_province
    FROM PROPERTY pr
    JOIN ADDRESS  a  ON pr.address_id = a.address_id
    WHERE pr.property_id = @property_id
    AND   pr.type        = 'land';

    SELECT
        p.name              AS owner_name,
        po.start_date       AS owned_from,
        po.end_date         AS owned_until,
        CASE
            WHEN po.end_date IS NULL THEN 'Current Owner'
            ELSE                         'Past Owner'
        END                 AS ownership_status,
        DATEDIFF(
            DAY,
            po.start_date,
            ISNULL(po.end_date, GETDATE())
        )                   AS days_owned
    FROM PROP_OWN po
    JOIN PERSON   p  ON po.person_id   = p.person_id
    WHERE po.property_id = @property_id
    ORDER BY po.start_date ASC;

    SELECT
        c.contract_id,
        c.contract_type,
        c.start_date                        AS contract_start,
        c.end_date                          AS contract_end,

        owner_p.name                        AS owner_at_time,
        po.start_date                       AS owner_start,
        po.end_date                         AS owner_end,

        buyer_p.name                        AS buyer_name,
        cust.max_budget                     AS buyer_max_budget,

        agent_p.name                        AS agent_name,
        ag.years_experience                 AS agent_experience,
        ag.rating                           AS agent_rating

    FROM CONTRACT  c

    JOIN CUSTOMER  cust     ON c.customer_id  = cust.person_id
    JOIN PERSON    buyer_p  ON cust.person_id  = buyer_p.person_id

    JOIN AGENT     ag       ON c.agent_id      = ag.person_id
    JOIN PERSON    agent_p  ON ag.person_id    = agent_p.person_id

    LEFT JOIN PROP_OWN po   ON  po.property_id = c.property_id
                            AND po.start_date  <= c.start_date
                            AND (po.end_date   >= c.start_date OR po.end_date IS NULL)
    LEFT JOIN PERSON   owner_p ON po.person_id = owner_p.person_id

    WHERE c.property_id = @property_id
    ORDER BY c.start_date ASC;

    SELECT
        c.contract_id,
        c.contract_type,
        pay.payment_id,
        pay.amount,
        pay.payment_date,
        pay.payment_method,
        SUM(pay.amount) OVER (
            PARTITION BY c.contract_id
        )                                   AS total_paid_for_contract
    FROM CONTRACT c
    JOIN PAYMENT  pay ON c.contract_id = pay.contract_id
    WHERE c.property_id = @property_id
    ORDER BY c.contract_id, pay.payment_date ASC;
END;
GO

CREATE PROCEDURE sp_GetAllLandSummary
    @sortBy    VARCHAR(10) = 'price',
    @direction VARCHAR(4)  = 'ASC'
AS
BEGIN

    IF @direction NOT IN ('ASC', 'DESC')   SET @direction = 'ASC';
    IF @sortBy    NOT IN ('price', 'area') SET @sortBy    = 'price';

    SELECT
        pr.property_id,
        pr.status,
        pr.area,
        pr.price,
        pr.description,
        a.street_address,
        a.ward_district,
        a.city_province,

        current_owner.name                  AS current_owner,

        latest.contract_id                  AS latest_contract_id,
        latest.contract_type                AS latest_contract_type,
        latest.start_date                   AS latest_contract_start,
        latest.end_date                     AS latest_contract_end,

        buyer_p.name                        AS latest_buyer

    FROM PROPERTY pr
    JOIN ADDRESS   a         ON pr.address_id     = a.address_id

    LEFT JOIN PROP_OWN   po  ON  po.property_id   = pr.property_id
                             AND po.end_date       IS NULL
    LEFT JOIN PERSON current_owner ON po.person_id = current_owner.person_id

    LEFT JOIN CONTRACT latest ON latest.contract_id = (
        SELECT TOP 1 contract_id
        FROM CONTRACT
        WHERE property_id = pr.property_id
        ORDER BY start_date DESC
    )

    LEFT JOIN CUSTOMER cust    ON latest.customer_id = cust.person_id
    LEFT JOIN PERSON   buyer_p ON cust.person_id     = buyer_p.person_id

    WHERE pr.type = 'land'

    ORDER BY
        CASE WHEN @direction = 'ASC'  AND @sortBy = 'price' THEN pr.price END ASC,
        CASE WHEN @direction = 'ASC'  AND @sortBy = 'area'  THEN pr.area  END ASC,
        CASE WHEN @direction = 'DESC' AND @sortBy = 'price' THEN pr.price END DESC,
        CASE WHEN @direction = 'DESC' AND @sortBy = 'area'  THEN pr.area  END DESC;
END;
GO

CREATE PROCEDURE sp_GetLandByBuyer
    @buyer_name VARCHAR(255)
AS
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM PERSON p
        JOIN CUSTOMER cust ON p.person_id  = cust.person_id
        JOIN CONTRACT c    ON cust.person_id = c.customer_id
        JOIN PROPERTY pr   ON c.property_id  = pr.property_id
        WHERE pr.type = 'land'
        AND   p.name  LIKE '%' + @buyer_name + '%'
    )
    BEGIN
        PRINT 'No land contracts found for buyer: ' + @buyer_name;
        RETURN;
    END;

    SELECT
        pr.property_id,
        pr.area,
        pr.price,
        pr.status,
        a.street_address,
        a.ward_district,
        a.city_province,
        buyer_p.name                        AS buyer_name,
        c.contract_id,
        c.contract_type,
        c.start_date                        AS contract_start,
        c.end_date                          AS contract_end,
        owner_p.name                        AS owner_at_time,
        agent_p.name                        AS agent_name
    FROM CONTRACT  c
    JOIN PROPERTY  pr       ON c.property_id  = pr.property_id
    JOIN ADDRESS   a        ON pr.address_id  = a.address_id
    JOIN CUSTOMER  cust     ON c.customer_id  = cust.person_id
    JOIN PERSON    buyer_p  ON cust.person_id = buyer_p.person_id
    JOIN AGENT     ag       ON c.agent_id     = ag.person_id
    JOIN PERSON    agent_p  ON ag.person_id   = agent_p.person_id
    LEFT JOIN PROP_OWN po   ON  po.property_id = c.property_id
                            AND po.start_date  <= c.start_date
                            AND (po.end_date   >= c.start_date OR po.end_date IS NULL)
    LEFT JOIN PERSON   owner_p ON po.person_id = owner_p.person_id
    WHERE pr.type      = 'land'
    AND   buyer_p.name LIKE '%' + @buyer_name + '%'
    ORDER BY c.start_date ASC;
END;
GO

CREATE PROCEDURE sp_GetLandByOwner
    @owner_name VARCHAR(255)
AS
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM PERSON p
        JOIN PROP_OWN po ON p.person_id   = po.person_id
        JOIN PROPERTY pr ON po.property_id = pr.property_id
        WHERE pr.type = 'land'
        AND   p.name  LIKE '%' + @owner_name + '%'
    )
    BEGIN
        PRINT 'No land properties found for owner: ' + @owner_name;
        RETURN;
    END;

    SELECT
        pr.property_id,
        pr.area,
        pr.price,
        pr.status,
        a.street_address,
        a.ward_district,
        a.city_province,
        owner_p.name                        AS owner_name,
        po.start_date                       AS owned_from,
        po.end_date                         AS owned_until,
        CASE
            WHEN po.end_date IS NULL THEN 'Current Owner'
            ELSE                         'Past Owner'
        END                                 AS ownership_status,
        DATEDIFF(
            DAY,
            po.start_date,
            ISNULL(po.end_date, GETDATE())
        )                                   AS days_owned
    FROM PROP_OWN po
    JOIN PROPERTY  pr      ON po.property_id = pr.property_id
    JOIN ADDRESS   a       ON pr.address_id  = a.address_id
    JOIN PERSON    owner_p ON po.person_id   = owner_p.person_id
    WHERE pr.type      = 'land'
    AND   owner_p.name LIKE '%' + @owner_name + '%'
    ORDER BY po.start_date ASC;
END;
GO
