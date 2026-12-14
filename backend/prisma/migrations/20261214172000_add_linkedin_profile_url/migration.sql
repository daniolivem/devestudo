ALTER TABLE "User"
ADD COLUMN "linkedinUrl" VARCHAR(255);

UPDATE "User"
SET
    "linkedinUrl" = "socialNetwork",
    "socialNetwork" = NULL
WHERE
    "socialNetwork" ~* '^https?://([a-z0-9-]+\.)?linkedin\.com(/|$)'
    AND "linkedinUrl" IS NULL;
