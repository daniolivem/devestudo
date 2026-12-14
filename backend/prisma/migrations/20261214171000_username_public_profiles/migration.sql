ALTER TABLE "User"
ADD COLUMN "username" VARCHAR(30);

WITH numbered_users AS (
    SELECT
        "id",
        ROW_NUMBER() OVER (ORDER BY "id")::TEXT AS suffix,
        COALESCE(
            NULLIF(
                TRIM(BOTH '-' FROM LOWER(REGEXP_REPLACE("name", '[^a-zA-Z0-9]+', '-', 'g'))),
                ''
            ),
            'usuario'
        ) AS base
    FROM "User"
)
UPDATE "User" AS users
SET "username" =
    LEFT(numbered_users.base, 29 - LENGTH(numbered_users.suffix))
    || '-'
    || numbered_users.suffix
FROM numbered_users
WHERE users."id" = numbered_users."id";

ALTER TABLE "User"
ALTER COLUMN "username" SET NOT NULL;

CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
