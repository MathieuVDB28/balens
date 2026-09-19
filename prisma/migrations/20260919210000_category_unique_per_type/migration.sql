-- A category is identified by its name *and* its direction: "Freelance" as
-- income and "Freelance" as an expense are two different categories, and the
-- old constraint made the second one impossible to create.

-- DropIndex
DROP INDEX "Category_userId_name_key";

-- CreateIndex
CREATE UNIQUE INDEX "Category_userId_name_type_key" ON "Category"("userId", "name", "type");
