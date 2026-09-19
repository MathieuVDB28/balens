/*
  Warnings:

  - You are about to drop the column `age` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `gender` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `lastName` on the `User` table. All the data in the column will be lost.

  These three were collected at signup and read nowhere in the application.
  Dropping them is the point: personal data that serves no purpose shouldn't be
  stored in the first place.
*/
-- AlterTable
ALTER TABLE "User" DROP COLUMN "age",
DROP COLUMN "gender",
DROP COLUMN "lastName";
