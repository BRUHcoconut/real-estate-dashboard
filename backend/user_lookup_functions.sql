
CREATE PROCEDURE sp_LookupUserByPhone
    @phone VARCHAR(20)
AS
BEGIN

    IF NOT EXISTS (
        SELECT 1 FROM PHONE_NUM
        WHERE phone_number IN (
            SELECT phone_number FROM PHONE_NUM
            WHERE country_code + phone_number LIKE '%' + @phone + '%'
        )
    )
    BEGIN

        IF NOT EXISTS (
            SELECT 1 FROM PHONE_NUM pn
            JOIN PERSON p ON pn.person_id = p.person_id
            WHERE CAST(pn.phone_number AS VARCHAR) LIKE '%' + @phone + '%'
        )
        BEGIN
            PRINT 'No user found with phone number containing: ' + @phone;
            RETURN;
        END;
    END;

    SELECT DISTINCT
        p.person_id,
        p.name,

        CASE
            WHEN ow.person_id IS NOT NULL AND ag.person_id IS NOT NULL THEN 'Owner & Agent'
            WHEN ow.person_id IS NOT NULL AND cu.person_id IS NOT NULL THEN 'Owner & Customer'
            WHEN ag.person_id IS NOT NULL AND cu.person_id IS NOT NULL THEN 'Agent & Customer'
            WHEN ow.person_id IS NOT NULL THEN 'Owner'
            WHEN ag.person_id IS NOT NULL THEN 'Agent'
            WHEN cu.person_id IS NOT NULL THEN 'Customer'
            ELSE 'Unknown'
        END                             AS role,

        ag.years_experience,
        ag.rating,

        cu.max_budget,

        STUFF((
            SELECT ', ' + pn2.country_code + ' ' + CAST(pn2.phone_number AS VARCHAR) + ' (' + pn2.phone_type + ')'
            FROM PHONE_NUM pn2
            WHERE pn2.person_id = p.person_id
            FOR XML PATH(''), TYPE
        ).value('.', 'NVARCHAR(MAX)'), 1, 2, '') AS all_phones,

        STUFF((
            SELECT ', ' + em.email_address + ' (' + em.email_type + ')'
            FROM EMAIL em
            WHERE em.person_id = p.person_id
            FOR XML PATH(''), TYPE
        ).value('.', 'NVARCHAR(MAX)'), 1, 2, '') AS all_emails

    FROM PHONE_NUM pn
    JOIN PERSON    p   ON pn.person_id  = p.person_id
    LEFT JOIN OWNER    ow  ON p.person_id   = ow.person_id
    LEFT JOIN AGENT    ag  ON p.person_id   = ag.person_id
    LEFT JOIN CUSTOMER cu  ON p.person_id   = cu.person_id
    WHERE CAST(pn.phone_number AS VARCHAR) LIKE '%' + @phone + '%';

    SELECT
        p.person_id,
        p.name                          AS owner_name,
        pr.property_id,
        pr.type,
        pr.status,
        pr.area,
        pr.price,
        pr.description,
        a.street_address,
        a.ward_district,
        a.city_province,
        po.start_date                   AS owned_from,
        po.end_date                     AS owned_until,
        CASE
            WHEN po.end_date IS NULL THEN 'Current Owner'
            ELSE                         'Past Owner'
        END                             AS ownership_status
    FROM PHONE_NUM pn
    JOIN PERSON    p   ON pn.person_id   = p.person_id
    JOIN PROP_OWN  po  ON p.person_id    = po.person_id
    JOIN PROPERTY  pr  ON po.property_id = pr.property_id
    JOIN ADDRESS   a   ON pr.address_id  = a.address_id
    WHERE CAST(pn.phone_number AS VARCHAR) LIKE '%' + @phone + '%'
    ORDER BY p.person_id, po.start_date ASC;
END;
GO

CREATE PROCEDURE sp_LookupUserByEmail
    @email VARCHAR(255)
AS
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM EMAIL
        WHERE email_address LIKE '%' + @email + '%'
    )
    BEGIN
        PRINT 'No user found with email containing: ' + @email;
        RETURN;
    END;

    SELECT DISTINCT
        p.person_id,
        p.name,

        CASE
            WHEN ow.person_id IS NOT NULL AND ag.person_id IS NOT NULL THEN 'Owner & Agent'
            WHEN ow.person_id IS NOT NULL AND cu.person_id IS NOT NULL THEN 'Owner & Customer'
            WHEN ag.person_id IS NOT NULL AND cu.person_id IS NOT NULL THEN 'Agent & Customer'
            WHEN ow.person_id IS NOT NULL THEN 'Owner'
            WHEN ag.person_id IS NOT NULL THEN 'Agent'
            WHEN cu.person_id IS NOT NULL THEN 'Customer'
            ELSE 'Unknown'
        END                             AS role,

        ag.years_experience,
        ag.rating,
        cu.max_budget,

        STUFF((
            SELECT ', ' + pn.country_code + ' ' + CAST(pn.phone_number AS VARCHAR) + ' (' + pn.phone_type + ')'
            FROM PHONE_NUM pn
            WHERE pn.person_id = p.person_id
            FOR XML PATH(''), TYPE
        ).value('.', 'NVARCHAR(MAX)'), 1, 2, '') AS all_phones,

        STUFF((
            SELECT ', ' + em2.email_address + ' (' + em2.email_type + ')'
            FROM EMAIL em2
            WHERE em2.person_id = p.person_id
            FOR XML PATH(''), TYPE
        ).value('.', 'NVARCHAR(MAX)'), 1, 2, '') AS all_emails

    FROM EMAIL     em
    JOIN PERSON    p   ON em.person_id  = p.person_id
    LEFT JOIN OWNER    ow  ON p.person_id   = ow.person_id
    LEFT JOIN AGENT    ag  ON p.person_id   = ag.person_id
    LEFT JOIN CUSTOMER cu  ON p.person_id   = cu.person_id
    WHERE em.email_address LIKE '%' + @email + '%';

    SELECT
        p.person_id,
        p.name                          AS owner_name,
        pr.property_id,
        pr.type,
        pr.status,
        pr.area,
        pr.price,
        pr.description,
        a.street_address,
        a.ward_district,
        a.city_province,
        po.start_date                   AS owned_from,
        po.end_date                     AS owned_until,
        CASE
            WHEN po.end_date IS NULL THEN 'Current Owner'
            ELSE                         'Past Owner'
        END                             AS ownership_status
    FROM EMAIL     em
    JOIN PERSON    p   ON em.person_id   = p.person_id
    JOIN PROP_OWN  po  ON p.person_id    = po.person_id
    JOIN PROPERTY  pr  ON po.property_id = pr.property_id
    JOIN ADDRESS   a   ON pr.address_id  = a.address_id
    WHERE em.email_address LIKE '%' + @email + '%'
    ORDER BY p.person_id, po.start_date ASC;
END;
GO

CREATE PROCEDURE sp_LookupUserByName
    @name VARCHAR(255)
AS
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM PERSON
        WHERE name LIKE '%' + @name + '%'
    )
    BEGIN
        PRINT 'No user found with name containing: ' + @name;
        RETURN;
    END;

    SELECT
        p.person_id,
        p.name,

        CASE
            WHEN ow.person_id IS NOT NULL AND ag.person_id IS NOT NULL THEN 'Owner & Agent'
            WHEN ow.person_id IS NOT NULL AND cu.person_id IS NOT NULL THEN 'Owner & Customer'
            WHEN ag.person_id IS NOT NULL AND cu.person_id IS NOT NULL THEN 'Agent & Customer'
            WHEN ow.person_id IS NOT NULL THEN 'Owner'
            WHEN ag.person_id IS NOT NULL THEN 'Agent'
            WHEN cu.person_id IS NOT NULL THEN 'Customer'
            ELSE 'Unknown'
        END                             AS role,

        ag.years_experience,
        ag.rating,
        cu.max_budget,

        STUFF((
            SELECT ', ' + pn.country_code + ' ' + CAST(pn.phone_number AS VARCHAR) + ' (' + pn.phone_type + ')'
            FROM PHONE_NUM pn
            WHERE pn.person_id = p.person_id
            FOR XML PATH(''), TYPE
        ).value('.', 'NVARCHAR(MAX)'), 1, 2, '') AS all_phones,

        STUFF((
            SELECT ', ' + em.email_address + ' (' + em.email_type + ')'
            FROM EMAIL em
            WHERE em.person_id = p.person_id
            FOR XML PATH(''), TYPE
        ).value('.', 'NVARCHAR(MAX)'), 1, 2, '') AS all_emails

    FROM PERSON    p
    LEFT JOIN OWNER    ow  ON p.person_id = ow.person_id
    LEFT JOIN AGENT    ag  ON p.person_id = ag.person_id
    LEFT JOIN CUSTOMER cu  ON p.person_id = cu.person_id
    WHERE p.name LIKE '%' + @name + '%'
    ORDER BY p.name ASC;

    SELECT
        p.person_id,
        p.name                          AS owner_name,
        pr.property_id,
        pr.type,
        pr.status,
        pr.area,
        pr.price,
        pr.description,
        a.street_address,
        a.ward_district,
        a.city_province,
        po.start_date                   AS owned_from,
        po.end_date                     AS owned_until,
        CASE
            WHEN po.end_date IS NULL THEN 'Current Owner'
            ELSE                         'Past Owner'
        END                             AS ownership_status
    FROM PERSON    p
    JOIN PROP_OWN  po  ON p.person_id    = po.person_id
    JOIN PROPERTY  pr  ON po.property_id = pr.property_id
    JOIN ADDRESS   a   ON pr.address_id  = a.address_id
    WHERE p.name LIKE '%' + @name + '%'
    ORDER BY p.person_id, po.start_date ASC;
END;
GO

CREATE PROCEDURE sp_LookupUser
    @searchBy   VARCHAR(10),
    @searchTerm VARCHAR(255)
AS
BEGIN

    IF @searchBy NOT IN ('phone', 'email', 'name')
    BEGIN
        PRINT 'Invalid search type. Use: phone, email, or name';
        RETURN;
    END;

    IF LEN(LTRIM(RTRIM(@searchTerm))) = 0
    BEGIN
        PRINT 'Search term cannot be empty.';
        RETURN;
    END;

    IF @searchBy = 'phone'
        EXEC sp_LookupUserByPhone @searchTerm;

    ELSE IF @searchBy = 'email'
        EXEC sp_LookupUserByEmail @searchTerm;

    ELSE IF @searchBy = 'name'
        EXEC sp_LookupUserByName @searchTerm;
END;
GO
