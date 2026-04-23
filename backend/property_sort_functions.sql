
CREATE PROCEDURE sp_SortPropertyByPrice
    @direction VARCHAR(4) = 'ASC'
AS
BEGIN
    IF @direction = 'DESC'
        SELECT
            pr.property_id,
            pr.type,
            pr.status,
            pr.area,
            pr.price,
            a.street_address,
            a.ward_district,
            a.city_province
        FROM PROPERTY pr
        JOIN ADDRESS  a ON pr.address_id = a.address_id
        ORDER BY pr.price DESC;
    ELSE
        SELECT
            pr.property_id,
            pr.type,
            pr.status,
            pr.area,
            pr.price,
            a.street_address,
            a.ward_district,
            a.city_province
        FROM PROPERTY pr
        JOIN ADDRESS  a ON pr.address_id = a.address_id
        ORDER BY pr.price ASC;
END;
GO

CREATE PROCEDURE sp_SortPropertyByType
    @direction VARCHAR(4) = 'ASC'
AS
BEGIN
    IF @direction = 'DESC'
        SELECT
            pr.property_id,
            pr.type,
            pr.status,
            pr.area,
            pr.price,
            a.street_address,
            a.ward_district,
            a.city_province
        FROM PROPERTY pr
        JOIN ADDRESS  a ON pr.address_id = a.address_id
        ORDER BY pr.type DESC;
    ELSE
        SELECT
            pr.property_id,
            pr.type,
            pr.status,
            pr.area,
            pr.price,
            a.street_address,
            a.ward_district,
            a.city_province
        FROM PROPERTY pr
        JOIN ADDRESS  a ON pr.address_id = a.address_id
        ORDER BY pr.type ASC;
END;
GO

CREATE PROCEDURE sp_SortPropertyByWard
    @direction VARCHAR(4) = 'ASC'
AS
BEGIN
    IF @direction = 'DESC'
        SELECT
            pr.property_id,
            pr.type,
            pr.status,
            pr.area,
            pr.price,
            a.street_address,
            a.ward_district,
            a.city_province
        FROM PROPERTY pr
        JOIN ADDRESS  a ON pr.address_id = a.address_id
        ORDER BY a.ward_district DESC;
    ELSE
        SELECT
            pr.property_id,
            pr.type,
            pr.status,
            pr.area,
            pr.price,
            a.street_address,
            a.ward_district,
            a.city_province
        FROM PROPERTY pr
        JOIN ADDRESS  a ON pr.address_id = a.address_id
        ORDER BY a.ward_district ASC;
END;
GO

CREATE PROCEDURE sp_SortPropertyByStreet
    @direction VARCHAR(4) = 'ASC'
AS
BEGIN
    IF @direction = 'DESC'
        SELECT
            pr.property_id,
            pr.type,
            pr.status,
            pr.area,
            pr.price,
            a.street_address,
            a.ward_district,
            a.city_province
        FROM PROPERTY pr
        JOIN ADDRESS  a ON pr.address_id = a.address_id
        ORDER BY a.street_address DESC;
    ELSE
        SELECT
            pr.property_id,
            pr.type,
            pr.status,
            pr.area,
            pr.price,
            a.street_address,
            a.ward_district,
            a.city_province
        FROM PROPERTY pr
        JOIN ADDRESS  a ON pr.address_id = a.address_id
        ORDER BY a.street_address ASC;
END;
GO

CREATE PROCEDURE sp_SortPropertyByCity
    @direction VARCHAR(4) = 'ASC'
AS
BEGIN
    IF @direction = 'DESC'
        SELECT
            pr.property_id,
            pr.type,
            pr.status,
            pr.area,
            pr.price,
            a.street_address,
            a.ward_district,
            a.city_province
        FROM PROPERTY pr
        JOIN ADDRESS  a ON pr.address_id = a.address_id
        ORDER BY a.city_province DESC;
    ELSE
        SELECT
            pr.property_id,
            pr.type,
            pr.status,
            pr.area,
            pr.price,
            a.street_address,
            a.ward_district,
            a.city_province
        FROM PROPERTY pr
        JOIN ADDRESS  a ON pr.address_id = a.address_id
        ORDER BY a.city_province ASC;
END;
GO

CREATE PROCEDURE sp_SortProperty
    @sortBy    VARCHAR(10) = 'price',
    @direction VARCHAR(4)  = 'ASC'
AS
BEGIN

    IF @direction NOT IN ('ASC', 'DESC')
        SET @direction = 'ASC';

    IF @sortBy NOT IN ('price', 'type', 'ward', 'street', 'city')
        SET @sortBy = 'price';

    IF @sortBy = 'price'
        EXEC sp_SortPropertyByPrice @direction;

    ELSE IF @sortBy = 'type'
        EXEC sp_SortPropertyByType @direction;

    ELSE IF @sortBy = 'ward'
        EXEC sp_SortPropertyByWard @direction;

    ELSE IF @sortBy = 'street'
        EXEC sp_SortPropertyByStreet @direction;

    ELSE IF @sortBy = 'city'
        EXEC sp_SortPropertyByCity @direction;
END;
GO

CREATE PROCEDURE sp_FilterAndSortProperty
    @status    VARCHAR(10) = 'all',
    @sortBy    VARCHAR(10) = 'price',
    @direction VARCHAR(4)  = 'ASC'
AS
BEGIN

    IF @direction NOT IN ('ASC', 'DESC')
        SET @direction = 'ASC';

    IF @sortBy NOT IN ('price', 'type', 'ward', 'street', 'city')
        SET @sortBy = 'price';

    IF @status NOT IN ('available', 'sold', 'rented', 'all')
        SET @status = 'all';

    SELECT
        pr.property_id,
        pr.type,
        pr.status,
        pr.area,
        pr.price,
        a.street_address,
        a.ward_district,
        a.city_province
    FROM PROPERTY pr
    JOIN ADDRESS  a ON pr.address_id = a.address_id
    WHERE
        (@status = 'all' OR pr.status = @status)
    ORDER BY
        CASE WHEN @direction = 'ASC' AND @sortBy = 'price'  THEN CAST(pr.price          AS VARCHAR(30)) END ASC,
        CASE WHEN @direction = 'ASC' AND @sortBy = 'type'   THEN pr.type                               END ASC,
        CASE WHEN @direction = 'ASC' AND @sortBy = 'ward'   THEN a.ward_district                       END ASC,
        CASE WHEN @direction = 'ASC' AND @sortBy = 'street' THEN a.street_address                      END ASC,
        CASE WHEN @direction = 'ASC' AND @sortBy = 'city'   THEN a.city_province                       END ASC,
        CASE WHEN @direction = 'DESC' AND @sortBy = 'price'  THEN CAST(pr.price         AS VARCHAR(30)) END DESC,
        CASE WHEN @direction = 'DESC' AND @sortBy = 'type'   THEN pr.type                              END DESC,
        CASE WHEN @direction = 'DESC' AND @sortBy = 'ward'   THEN a.ward_district                      END DESC,
        CASE WHEN @direction = 'DESC' AND @sortBy = 'street' THEN a.street_address                     END DESC,
        CASE WHEN @direction = 'DESC' AND @sortBy = 'city'   THEN a.city_province                      END DESC;
END;
GO
