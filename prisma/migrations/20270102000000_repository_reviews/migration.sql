-- CreateTable
CREATE TABLE "repository_reviews" (
    "id" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "commitSha" TEXT,
    "sampledFiles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "model" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "tokensUsed" INTEGER,
    "durationMs" INTEGER,
    "overallScore" INTEGER,
    "grade" TEXT,
    "result" JSONB,
    "criticalCount" INTEGER NOT NULL DEFAULT 0,
    "highCount" INTEGER NOT NULL DEFAULT 0,
    "mediumCount" INTEGER NOT NULL DEFAULT 0,
    "lowCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "repository_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "repository_reviews_repositoryId_createdAt_id_idx" ON "repository_reviews"("repositoryId", "createdAt", "id");

-- AddForeignKey
ALTER TABLE "repository_reviews" ADD CONSTRAINT "repository_reviews_repositoryId_fkey" FOREIGN KEY ("repositoryId") REFERENCES "repositories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
