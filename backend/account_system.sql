CREATE TABLE ACCOUNT (
    account_id      INT             PRIMARY KEY IDENTITY(1,1),
    person_id       INT             NOT NULL UNIQUE,
    username        VARCHAR(50)     NOT NULL UNIQUE,
    password_hash   VARCHAR(255)    NOT NULL,
    account_role    VARCHAR(10)     NOT NULL,
    is_active       BIT             NOT NULL DEFAULT 1,
    created_at      DATETIME        NOT NULL DEFAULT GETDATE(),
    last_login      DATETIME        NULL,
    CONSTRAINT fk_account_person FOREIGN KEY (person_id) REFERENCES PERSON(person_id),
    CONSTRAINT chk_account_role  CHECK (account_role IN ('owner', 'agent', 'customer'))
);
GO
CREATE PROCEDURE sp_SignUp
    @name           VARCHAR(255),
    @username       VARCHAR(50),
    @password_hash  VARCHAR(255),
    @role           VARCHAR(10),
    @email          VARCHAR(255),
    @phone          VARCHAR(20),
    @country_code   VARCHAR(10)  = '+84',
    @years_exp      INT          = NULL,
    @max_budget     DECIMAL(15,2)= NULL
AS
BEGIN
    SET NOCOUNT ON;
    IF @role NOT IN ('owner', 'agent', 'customer')
    BEGIN
        SELECT 'error' AS status, 'Invalid role. Must be: owner, agent, or customer.' AS message;
        RETURN;
    END;
    IF EXISTS (SELECT 1 FROM ACCOUNT WHERE username = @username)
    BEGIN
        SELECT 'error' AS status, 'Username already taken. Please choose another.' AS message;
        RETURN;
    END;
    IF EXISTS (SELECT 1 FROM EMAIL WHERE email_address = @email)
    BEGIN
        SELECT 'error' AS status, 'Email address is already registered.' AS message;
        RETURN;
    END;
    IF @role = 'agent' AND (@years_exp IS NULL OR @years_exp < 0)
    BEGIN
        SELECT 'error' AS status, 'Agents must provide valid years of experience.' AS message;
        RETURN;
    END;
    BEGIN TRANSACTION;
    BEGIN TRY
        DECLARE @new_person_id INT;
        SELECT @new_person_id = ISNULL(MAX(person_id), 0) + 1 FROM PERSON;
        INSERT INTO PERSON (person_id, name)
        VALUES (@new_person_id, @name);
        IF @role = 'owner'
            INSERT INTO OWNER (person_id) VALUES (@new_person_id);
        ELSE IF @role = 'agent'
            INSERT INTO AGENT (person_id, years_experience, rating)
            VALUES (@new_person_id, @years_exp, NULL);
        ELSE IF @role = 'customer'
            INSERT INTO CUSTOMER (person_id, max_budget)
            VALUES (@new_person_id, @max_budget);
        DECLARE @new_email_id INT;
        SELECT @new_email_id = ISNULL(MAX(email_id), 0) + 1 FROM EMAIL;
        INSERT INTO EMAIL (email_id, person_id, email_address, email_type)
        VALUES (@new_email_id, @new_person_id, @email, 'personal');
        DECLARE @new_phone_id INT;
        SELECT @new_phone_id = ISNULL(MAX(phone_id), 0) + 1 FROM PHONE_NUM;
        INSERT INTO PHONE_NUM (phone_id, person_id, country_code, phone_type, phone_number)
        VALUES (@new_phone_id, @new_person_id, @country_code, 'mobile', @phone);
        INSERT INTO ACCOUNT (person_id, username, password_hash, account_role, is_active, created_at)
        VALUES (@new_person_id, @username, @password_hash, @role, 1, GETDATE());
        COMMIT TRANSACTION;
        SELECT
            'success'           AS status,
            'Account created successfully.' AS message,
            @new_person_id      AS person_id,
            @name               AS name,
            @username           AS username,
            @role               AS role,
            GETDATE()           AS created_at;
    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        SELECT
            'error'             AS status,
            ERROR_MESSAGE()     AS message;
    END CATCH;
END;
GO
CREATE PROCEDURE sp_Login
    @username       VARCHAR(50),
    @password_hash  VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM ACCOUNT WHERE username = @username)
    BEGIN
        SELECT 'error' AS status, 'Username not found.' AS message;
        RETURN;
    END;
    IF EXISTS (SELECT 1 FROM ACCOUNT WHERE username = @username AND is_active = 0)
    BEGIN
        SELECT 'error' AS status, 'Account is deactivated. Contact support.' AS message;
        RETURN;
    END;
    IF NOT EXISTS (
        SELECT 1 FROM ACCOUNT
        WHERE username      = @username
        AND   password_hash = @password_hash
    )
    BEGIN
        SELECT 'error' AS status, 'Incorrect password.' AS message;
        RETURN;
    END;
    UPDATE ACCOUNT
    SET last_login = GETDATE()
    WHERE username = @username;
    SELECT
        'success'               AS status,
        'Login successful.'     AS message,
        ac.account_id,
        ac.username,
        ac.account_role         AS role,
        ac.last_login,
        ac.created_at,
        p.person_id,
        p.name,
        ag.years_experience,
        ag.rating,
        cu.max_budget,
        STUFF((
            SELECT ', ' + pn.country_code + ' ' + CAST(pn.phone_number AS VARCHAR) + ' (' + pn.phone_type + ')'
            FROM PHONE_NUM pn
            WHERE pn.person_id = p.person_id
            FOR XML PATH(''), TYPE
        ).value('.', 'NVARCHAR(MAX)'), 1, 2, '') AS phones,
        STUFF((
            SELECT ', ' + em.email_address + ' (' + em.email_type + ')'
            FROM EMAIL em
            WHERE em.person_id = p.person_id
            FOR XML PATH(''), TYPE
        ).value('.', 'NVARCHAR(MAX)'), 1, 2, '') AS emails
    FROM ACCOUNT   ac
    JOIN PERSON    p   ON ac.person_id = p.person_id
    LEFT JOIN AGENT    ag  ON p.person_id  = ag.person_id
    LEFT JOIN CUSTOMER cu  ON p.person_id  = cu.person_id;
END;
GO
CREATE PROCEDURE sp_ChangePassword
    @username           VARCHAR(50),
    @old_password_hash  VARCHAR(255),
    @new_password_hash  VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (
        SELECT 1 FROM ACCOUNT
        WHERE username      = @username
        AND   password_hash = @old_password_hash
    )
    BEGIN
        SELECT 'error' AS status, 'Current password is incorrect.' AS message;
        RETURN;
    END;
    UPDATE ACCOUNT
    SET password_hash = @new_password_hash
    WHERE username    = @username;
    SELECT 'success' AS status, 'Password changed successfully.' AS message;
END;
GO
CREATE PROCEDURE sp_DeactivateAccount
    @username       VARCHAR(50),
    @password_hash  VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (
        SELECT 1 FROM ACCOUNT
        WHERE username      = @username
        AND   password_hash = @password_hash
    )
    BEGIN
        SELECT 'error' AS status, 'Invalid credentials.' AS message;
        RETURN;
    END;
    UPDATE ACCOUNT
    SET is_active = 0
    WHERE username = @username;
    SELECT 'success' AS status, 'Account deactivated successfully.' AS message;
END;
GO
