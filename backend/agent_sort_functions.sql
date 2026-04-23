CREATE PROCEDURE sp_SortAgentByRating
    @direction VARCHAR(4) = 'DESC'
AS
BEGIN
    IF @direction = 'ASC'
        SELECT
            a.person_id,
            p.name              AS agent_name,
            a.years_experience,
            a.rating
        FROM AGENT  a
        JOIN PERSON p ON a.person_id = p.person_id
        ORDER BY a.rating ASC;
    ELSE
        SELECT
            a.person_id,
            p.name              AS agent_name,
            a.years_experience,
            a.rating
        FROM AGENT  a
        JOIN PERSON p ON a.person_id = p.person_id
        ORDER BY a.rating DESC;
END;
GO

CREATE PROCEDURE sp_SortAgentByExperience
    @direction VARCHAR(4) = 'DESC'
AS
BEGIN
    IF @direction = 'ASC'
        SELECT
            a.person_id,
            p.name              AS agent_name,
            a.years_experience,
            a.rating
        FROM AGENT  a
        JOIN PERSON p ON a.person_id = p.person_id
        ORDER BY a.years_experience ASC;
    ELSE
        SELECT
            a.person_id,
            p.name              AS agent_name,
            a.years_experience,
            a.rating
        FROM AGENT  a
        JOIN PERSON p ON a.person_id = p.person_id
        ORDER BY a.years_experience DESC;
END;
GO

CREATE PROCEDURE sp_SortAgent
    @sortBy    VARCHAR(10) = 'rating',
    @direction VARCHAR(4)  = 'DESC'
AS
BEGIN

    IF @direction NOT IN ('ASC', 'DESC')
        SET @direction = 'DESC';

    IF @sortBy NOT IN ('rating', 'experience')
        SET @sortBy = 'rating';

    IF @sortBy = 'rating'
        EXEC sp_SortAgentByRating @direction;

    ELSE IF @sortBy = 'experience'
        EXEC sp_SortAgentByExperience @direction;
END;
GO

CREATE PROCEDURE sp_SortAgentPerformance
    @sortBy    VARCHAR(10) = 'rating',
    @direction VARCHAR(4)  = 'DESC'
AS
BEGIN

    IF @direction NOT IN ('ASC', 'DESC')
        SET @direction = 'DESC';

    IF @sortBy NOT IN ('rating', 'experience', 'contracts', 'viewings')
        SET @sortBy = 'rating';

    SELECT
        a.person_id,
        p.name                              AS agent_name,
        a.years_experience,
        a.rating,
        COUNT(DISTINCT c.contract_id)       AS total_contracts,
        COUNT(DISTINCT v.viewing_id)        AS total_viewings,
        ISNULL(AVG(pay.amount), 0)          AS avg_payment_collected
    FROM AGENT   a
    JOIN PERSON  p   ON a.person_id   = p.person_id
    LEFT JOIN CONTRACT c   ON a.person_id   = c.agent_id
    LEFT JOIN VIEWING  v   ON a.person_id   = v.agent_id
    LEFT JOIN PAYMENT  pay ON c.contract_id = pay.contract_id
    GROUP BY
        a.person_id,
        p.name,
        a.years_experience,
        a.rating
    ORDER BY
        CASE WHEN @direction = 'ASC'  AND @sortBy = 'rating'     THEN a.rating                        END ASC,
        CASE WHEN @direction = 'ASC'  AND @sortBy = 'experience'  THEN a.years_experience              END ASC,
        CASE WHEN @direction = 'ASC'  AND @sortBy = 'contracts'   THEN COUNT(DISTINCT c.contract_id)  END ASC,
        CASE WHEN @direction = 'ASC'  AND @sortBy = 'viewings'    THEN COUNT(DISTINCT v.viewing_id)   END ASC,
        CASE WHEN @direction = 'DESC' AND @sortBy = 'rating'      THEN a.rating                       END DESC,
        CASE WHEN @direction = 'DESC' AND @sortBy = 'experience'  THEN a.years_experience             END DESC,
        CASE WHEN @direction = 'DESC' AND @sortBy = 'contracts'   THEN COUNT(DISTINCT c.contract_id)  END DESC,
        CASE WHEN @direction = 'DESC' AND @sortBy = 'viewings'    THEN COUNT(DISTINCT v.viewing_id)   END DESC;
END;
GO
