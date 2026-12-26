CREATE TABLE "products" (
	"id" text PRIMARY KEY NOT NULL,
	"stripe_price_id" text NOT NULL,
	"type" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "products_stripe_price_id_unique" UNIQUE("stripe_price_id")
);
