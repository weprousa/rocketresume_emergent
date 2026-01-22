import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth, api } from "../App";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Rocket, Check, Crown, ArrowLeft, Zap, Shield, Star } from "lucide-react";
import { toast } from "sonner";

const PricingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [pricing, setPricing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(null);

  useEffect(() => {
    fetchPricing();
  }, []);

  const fetchPricing = async () => {
    try {
      const response = await api.get("/payments/pricing");
      setPricing(response.data.pricing || []);
    } catch (error) {
      console.error("Failed to fetch pricing:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async (tier) => {
    if (!user) {
      toast.error("Please login to subscribe");
      navigate("/login");
      return;
    }

    if (tier === "free") {
      toast.info("You already have access to the free tier!");
      return;
    }

    setCheckoutLoading(tier);
    try {
      const response = await api.post("/payments/checkout", {
        tier,
        origin_url: window.location.origin
      });

      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (error) {
      toast.error("Failed to start checkout. Please try again.");
    } finally {
      setCheckoutLoading(null);
    }
  };

  const defaultPricing = [
    {
      tier: "free",
      name: "Free",
      price: 0.00,
      features: [
        "1 Resume",
        "3 Basic Templates",
        "PDF Export",
        "Basic AI Suggestions",
        "Email Support"
      ]
    },
    {
      tier: "gold",
      name: "Gold",
      price: 9.99,
      popular: true,
      features: [
        "10 Resumes",
        "All Templates",
        "PDF & Word Export",
        "Advanced AI Features",
        "ATS Optimization",
        "Knowledge Base Access",
        "Priority Support"
      ]
    },
    {
      tier: "platinum",
      name: "Platinum",
      price: 19.99,
      features: [
        "Unlimited Resumes",
        "All Premium Templates",
        "All Export Options",
        "Full Rocket AI Access",
        "ATS Score Analysis",
        "Complete Knowledge Base",
        "Video Tutorials",
        "24/7 Priority Support",
        "LinkedIn Optimization"
      ]
    }
  ];

  const displayPricing = pricing.length > 0 ? pricing : defaultPricing;

  return (
    <div className="min-h-screen bg-background" data-testid="pricing-page">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <Rocket className="w-8 h-8 text-primary" />
              <span className="text-xl font-bold">Rocket Resume</span>
            </Link>
            <div className="flex items-center gap-4">
              {user ? (
                <Button onClick={() => navigate("/dashboard")}>Dashboard</Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => navigate("/login")}>Log In</Button>
                  <Button onClick={() => navigate("/register")}>Get Started</Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-16 text-center">
        <div className="max-w-3xl mx-auto px-4">
          <Badge variant="outline" className="mb-4">Simple Pricing</Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Choose Your Plan
          </h1>
          <p className="text-lg text-muted-foreground">
            Start free and upgrade as you grow. All plans include our core resume builder.
          </p>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="pb-20">
        <div className="max-w-6xl mx-auto px-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-8">
              {displayPricing.map((plan) => (
                <Card 
                  key={plan.tier} 
                  className={`relative hover-lift ${plan.popular ? 'border-primary shadow-lg scale-105' : ''}`}
                  data-testid={`pricing-card-${plan.tier}`}
                >
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                      <Badge className="gap-1">
                        <Star className="w-3 h-3" /> Most Popular
                      </Badge>
                    </div>
                  )}
                  <CardHeader className="text-center pb-2">
                    <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                      {plan.tier === "platinum" ? (
                        <Crown className="w-6 h-6 text-primary" />
                      ) : plan.tier === "gold" ? (
                        <Zap className="w-6 h-6 text-primary" />
                      ) : (
                        <Shield className="w-6 h-6 text-primary" />
                      )}
                    </div>
                    <CardTitle className="text-2xl">{plan.name}</CardTitle>
                    <CardDescription>
                      <span className="text-4xl font-bold text-foreground">${plan.price}</span>
                      <span className="text-muted-foreground">/month</span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <ul className="space-y-3">
                      {plan.features.map((feature, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm">
                          <Check className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Button 
                      className="w-full" 
                      variant={plan.popular ? "default" : "outline"}
                      onClick={() => handleSubscribe(plan.tier)}
                      disabled={checkoutLoading === plan.tier || (user?.subscription_tier === plan.tier)}
                      data-testid={`subscribe-${plan.tier}-btn`}
                    >
                      {checkoutLoading === plan.tier ? (
                        <span className="spinner" />
                      ) : user?.subscription_tier === plan.tier ? (
                        "Current Plan"
                      ) : plan.tier === "free" ? (
                        "Get Started Free"
                      ) : (
                        `Upgrade to ${plan.name}`
                      )}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-16 bg-muted/50">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold mb-8">Trusted by Professionals Worldwide</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 items-center justify-center opacity-50">
            {["Google", "Microsoft", "Amazon", "Meta"].map((company) => (
              <div key={company} className="text-lg font-bold text-muted-foreground">
                {company}
              </div>
            ))}
          </div>
          <p className="mt-8 text-muted-foreground">
            Our users have landed jobs at these companies and many more.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-center mb-8">Frequently Asked Questions</h2>
          <div className="space-y-6">
            {[
              { q: "Can I change plans anytime?", a: "Yes! You can upgrade or downgrade your plan at any time. Changes take effect immediately." },
              { q: "Is there a refund policy?", a: "We offer a 7-day money-back guarantee. If you're not satisfied, contact us for a full refund." },
              { q: "What payment methods do you accept?", a: "We accept all major credit cards through our secure Stripe payment processing." },
              { q: "Do I need a credit card for the free plan?", a: "No! You can start with the free plan without entering any payment information." },
            ].map((faq, i) => (
              <div key={i} className="p-4 rounded-lg border border-border">
                <h3 className="font-semibold mb-2">{faq.q}</h3>
                <p className="text-muted-foreground text-sm">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2025 Rocket Resume by Anwar v0.1. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default PricingPage;
