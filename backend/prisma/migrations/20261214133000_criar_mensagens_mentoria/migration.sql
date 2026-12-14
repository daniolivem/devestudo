CREATE TABLE "MentorshipMessage" (
    "id" TEXT NOT NULL,
    "content" VARCHAR(1000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "mentorshipId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,

    CONSTRAINT "MentorshipMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MentorshipMessage_mentorshipId_createdAt_idx"
ON "MentorshipMessage"("mentorshipId", "createdAt");

ALTER TABLE "MentorshipMessage"
ADD CONSTRAINT "MentorshipMessage_mentorshipId_fkey"
FOREIGN KEY ("mentorshipId") REFERENCES "Mentorship"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MentorshipMessage"
ADD CONSTRAINT "MentorshipMessage_senderId_fkey"
FOREIGN KEY ("senderId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
