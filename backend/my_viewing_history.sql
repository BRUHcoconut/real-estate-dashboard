
CREATE PROCEDURE sp_MyViewingHistory
    @customer_id  INT,
    @status       VARCHAR(10)  = 'all',
    @sortBy       VARCHAR(10)  = 'date',
    @direction    VARCHAR(4)   = 'DESC'
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM CUSTOMER WHERE person_id = @customer_id)
    BEGIN
        SELECT 'error' AS status, 'Customer not found.' AS message;
        RETURN;
    END;

    IF @status    NOT IN ('scheduled','completed','cancelled','all') SET @status = 'all';
    IF @sortBy    NOT IN ('date','status','property')               SET @sortBy = 'date';
    IF @direction NOT IN ('ASC','DESC')                             SET @direction = 'DESC';

    SELECT
        p.name                              AS customer_name,
        cu.max_budget,
        COUNT(v.viewing_id)                 AS total_viewings,
        SUM(CASE WHEN v.viewing_status = 'scheduled'  THEN 1 ELSE 0 END) AS scheduled_count,
        SUM(CASE WHEN v.viewing_status = 'completed'  THEN 1 ELSE 0 END) AS completed_count,
        SUM(CASE WHEN v.viewing_status = 'cancelled'  THEN 1 ELSE 0 END) AS cancelled_count,
        SUM(CASE WHEN v.feedback IS NOT NULL           THEN 1 ELSE 0 END) AS reviews_left,
        COUNT(DISTINCT v.property_id)       AS unique_properties_viewed
    FROM PERSON    p
    JOIN CUSTOMER  cu ON p.person_id    = cu.person_id
    LEFT JOIN VIEWING v  ON v.customer_id = @customer_id
    WHERE p.person_id = @customer_id
    GROUP BY p.name, cu.max_budget;

    SELECT
        v.viewing_id,
        v.view_date,
        v.viewing_status,
        v.feedback,

        pr.property_id,
        pr.type                             AS property_type,
        pr.status                           AS property_status,
        pr.area,
        pr.price,
        pr.description,
        a.street_address,
        a.ward_district,
        a.city_province,

        agent_p.name                        AS agent_name,
        ag.years_experience                 AS agent_experience,
        ag.rating                           AS agent_rating,

        CASE
            WHEN EXISTS (
                SELECT 1 FROM CONTRACT c
                WHERE c.property_id = v.property_id
                AND   c.customer_id = v.customer_id
                AND   c.start_date >= v.view_date
            )
            THEN 'Yes' ELSE 'No'
        END                                 AS led_to_contract,

        DATEDIFF(DAY, v.view_date, GETDATE()) AS days_ago

    FROM VIEWING   v
    JOIN PROPERTY  pr      ON v.property_id  = pr.property_id
    JOIN ADDRESS   a       ON pr.address_id  = a.address_id
    JOIN AGENT     ag      ON v.agent_id     = ag.person_id
    JOIN PERSON    agent_p ON ag.person_id   = agent_p.person_id
    WHERE v.customer_id = @customer_id
    AND   (@status = 'all' OR v.viewing_status = @status)
    ORDER BY
        CASE WHEN @direction='ASC'  AND @sortBy='date'     THEN v.view_date            END ASC,
        CASE WHEN @direction='DESC' AND @sortBy='date'     THEN v.view_date            END DESC,
        CASE WHEN @direction='ASC'  AND @sortBy='status'   THEN v.viewing_status       END ASC,
        CASE WHEN @direction='DESC' AND @sortBy='status'   THEN v.viewing_status       END DESC,
        CASE WHEN @direction='ASC'  AND @sortBy='property' THEN pr.type                END ASC,
        CASE WHEN @direction='DESC' AND @sortBy='property' THEN pr.type                END DESC;
END;
GO

CREATE PROCEDURE sp_MyViewingHistoryByDateRange
    @customer_id  INT,
    @date_from    DATE,
    @date_to      DATE,
    @status       VARCHAR(10) = 'all'
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM CUSTOMER WHERE person_id = @customer_id)
    BEGIN
        SELECT 'error' AS status, 'Customer not found.' AS message; RETURN;
    END;

    IF @date_from > @date_to
    BEGIN
        SELECT 'error' AS status, 'Start date must be before end date.' AS message; RETURN;
    END;

    IF @status NOT IN ('scheduled','completed','cancelled','all') SET @status = 'all';

    SELECT
        v.viewing_id,
        v.view_date,
        v.viewing_status,
        v.feedback,
        pr.property_id,
        pr.type                             AS property_type,
        pr.price,
        a.street_address,
        a.ward_district,
        a.city_province,
        agent_p.name                        AS agent_name,
        ag.rating                           AS agent_rating,
        CASE
            WHEN EXISTS (
                SELECT 1 FROM CONTRACT c
                WHERE c.property_id = v.property_id
                AND   c.customer_id = v.customer_id
                AND   c.start_date >= v.view_date
            )
            THEN 'Yes' ELSE 'No'
        END                                 AS led_to_contract
    FROM VIEWING   v
    JOIN PROPERTY  pr      ON v.property_id = pr.property_id
    JOIN ADDRESS   a       ON pr.address_id = a.address_id
    JOIN AGENT     ag      ON v.agent_id    = ag.person_id
    JOIN PERSON    agent_p ON ag.person_id  = agent_p.person_id
    WHERE v.customer_id = @customer_id
    AND   v.view_date   BETWEEN @date_from AND @date_to
    AND   (@status = 'all' OR v.viewing_status = @status)
    ORDER BY v.view_date DESC;
END;
GO

CREATE PROCEDURE sp_MyViewingHistoryByType
    @customer_id   INT,
    @property_type VARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM CUSTOMER WHERE person_id = @customer_id)
    BEGIN
        SELECT 'error' AS status, 'Customer not found.' AS message; RETURN;
    END;

    SELECT
        v.viewing_id,
        v.view_date,
        v.viewing_status,
        v.feedback,
        pr.property_id,
        pr.type                             AS property_type,
        pr.status                           AS property_status,
        pr.area,
        pr.price,
        a.street_address,
        a.ward_district,
        a.city_province,
        agent_p.name                        AS agent_name,
        ag.rating                           AS agent_rating
    FROM VIEWING   v
    JOIN PROPERTY  pr      ON v.property_id = pr.property_id
    JOIN ADDRESS   a       ON pr.address_id = a.address_id
    JOIN AGENT     ag      ON v.agent_id    = ag.person_id
    JOIN PERSON    agent_p ON ag.person_id  = agent_p.person_id
    WHERE v.customer_id = @customer_id
    AND   pr.type       = @property_type
    ORDER BY v.view_date DESC;
END;
GO

CREATE PROCEDURE sp_MyViewingDetail
    @customer_id INT,
    @viewing_id  INT
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (
        SELECT 1 FROM VIEWING
        WHERE viewing_id  = @viewing_id
        AND   customer_id = @customer_id
    )
    BEGIN
        SELECT 'error' AS status,
               'Viewing not found or does not belong to this customer.' AS message;
        RETURN;
    END;

    SELECT
        v.viewing_id,
        v.view_date,
        v.viewing_status,
        v.feedback,

        cust_p.name                         AS customer_name,
        cu.max_budget,

        pr.property_id,
        pr.type                             AS property_type,
        pr.status                           AS property_status,
        pr.area,
        pr.price,
        pr.description,
        a.street_address,
        a.ward_district,
        a.city_province,

        agent_p.name                        AS agent_name,
        ag.years_experience,
        ag.rating                           AS agent_rating,

        CASE
            WHEN EXISTS (
                SELECT 1 FROM CONTRACT c
                WHERE c.property_id = v.property_id
                AND   c.customer_id = v.customer_id
                AND   c.start_date >= v.view_date
            )
            THEN 'Yes' ELSE 'No'
        END                                 AS led_to_contract,

        outcome_c.contract_id,
        outcome_c.contract_type,
        outcome_c.start_date                AS contract_signed_date,
        outcome_c.end_date                  AS contract_end_date

    FROM VIEWING   v
    JOIN CUSTOMER  cu       ON v.customer_id = cu.person_id
    JOIN PERSON    cust_p   ON cu.person_id  = cust_p.person_id
    JOIN PROPERTY  pr       ON v.property_id = pr.property_id
    JOIN ADDRESS   a        ON pr.address_id = a.address_id
    JOIN AGENT     ag       ON v.agent_id    = ag.person_id
    JOIN PERSON    agent_p  ON ag.person_id  = agent_p.person_id
    LEFT JOIN CONTRACT outcome_c
                            ON  outcome_c.property_id = v.property_id
                            AND outcome_c.customer_id = v.customer_id
                            AND outcome_c.start_date >= v.view_date
    WHERE v.viewing_id  = @viewing_id
    AND   v.customer_id = @customer_id;

    SELECT
        v2.viewing_id,
        v2.view_date,
        v2.viewing_status,
        v2.feedback,
        other_p.name                        AS other_customer
    FROM VIEWING  v
    JOIN VIEWING  v2       ON  v2.property_id  = v.property_id
                           AND v2.customer_id <> v.customer_id
                           AND v2.viewing_status = 'completed'
                           AND v2.feedback IS NOT NULL
    JOIN CUSTOMER other_cu ON v2.customer_id   = other_cu.person_id
    JOIN PERSON   other_p  ON other_cu.person_id = other_p.person_id
    WHERE v.viewing_id = @viewing_id
    ORDER BY v2.view_date DESC;
END;
GO

CREATE PROCEDURE sp_MyViewings
    @customer_id   INT,
    @mode          VARCHAR(10)  = 'all',
    @status        VARCHAR(10)  = 'all',
    @sortBy        VARCHAR(10)  = 'date',
    @direction     VARCHAR(4)   = 'DESC',
    @date_from     DATE         = NULL,
    @date_to       DATE         = NULL,
    @property_type VARCHAR(50)  = NULL,
    @viewing_id    INT          = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @mode NOT IN ('all','daterange','type','detail')
    BEGIN
        SELECT 'error' AS status,
               'Invalid mode. Use: all, daterange, type, or detail.' AS message;
        RETURN;
    END;

    IF @mode = 'all'
        EXEC sp_MyViewingHistory @customer_id, @status, @sortBy, @direction;

    ELSE IF @mode = 'daterange'
    BEGIN
        IF @date_from IS NULL OR @date_to IS NULL
        BEGIN
            SELECT 'error' AS status, 'date_from and date_to are required for daterange mode.' AS message;
            RETURN;
        END;
        EXEC sp_MyViewingHistoryByDateRange @customer_id, @date_from, @date_to, @status;
    END

    ELSE IF @mode = 'type'
    BEGIN
        IF @property_type IS NULL OR LEN(LTRIM(RTRIM(@property_type))) = 0
        BEGIN
            SELECT 'error' AS status, 'property_type is required for type mode.' AS message;
            RETURN;
        END;
        EXEC sp_MyViewingHistoryByType @customer_id, @property_type;
    END

    ELSE IF @mode = 'detail'
    BEGIN
        IF @viewing_id IS NULL
        BEGIN
            SELECT 'error' AS status, 'viewing_id is required for detail mode.' AS message;
            RETURN;
        END;
        EXEC sp_MyViewingDetail @customer_id, @viewing_id;
    END;
END;
GO
