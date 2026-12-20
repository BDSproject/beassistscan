-- AgencyLead : demandes de devis pour la création de boutique e-commerce (agence)
CREATE TABLE "AgencyLead" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "storeName" TEXT,
    "monthlyRevenue" DOUBLE PRECISION,
    "message" TEXT,
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgencyLead_pkey" PRIMARY KEY ("id")
);
