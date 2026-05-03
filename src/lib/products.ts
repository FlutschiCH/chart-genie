export type ProductMode = "payment" | "subscription";

export interface Product {
  id: string;
  name: string;
  description: string;
  price: string;
  interval: string;
  stripeId: string;
  mode: ProductMode;
  buttonText: string;
  features: string[];
  highlight?: string; // Optional badge text (e.g., "Best Value")
  icon: "message" | "zap";
}

export const PRODUCTS: Product[] = [
  {
    id: "starter-plan",
    name: "Starter Plan",
    description: "100 AI prompts every month",
    price: "$5 ",
    interval: "/month",
    stripeId: "price_1TMaEfE34Ju4l8RDXyr1mhbw",
    mode: "subscription",
    buttonText: "Subscribe Now",
    icon: "zap",
    highlight: "Monthly Subscription",
    features: ["100 AI Prompts / month", "Priority processing"],
  },
  {
    id: "standard-plan",
    name: "Standard Plan",
    description: "200 AI prompts every month",
    price: "$8 ",
    interval: "/month",
    stripeId: "price_1TMaerE34Ju4l8RDvNX1cXcX",
    mode: "subscription",
    buttonText: "Subscribe Now",
    icon: "zap",
    highlight: "Monthly Subscription",
    features: [
      "200 AI Prompts / month",
      "Priority processing",
      "Advanced models",
    ],
  },
  {
    id: "advanced-plan",
    name: "Advanced Plan",
    description: "500 AI prompts every month",
    price: "$20 ",
    interval: "/month",
    stripeId: "price_1TMaeZE34Ju4l8RDAPenSvKt",
    mode: "subscription",
    buttonText: "Subscribe Now",
    icon: "zap",
    highlight: "Monthly Subscription",
    features: [
      "500 AI Prompts / month",
      "Priority processing",
      "Advanced models",
      "Premium support",
    ],
  },
];
