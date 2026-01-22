import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAuth, api } from "../App";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { CheckCircle, Rocket, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";

const PaymentSuccessPage = () => {
  const navigate = useNavigate();
  const { checkAuth } = useAuth();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState("loading"); // loading, success, error
  const [paymentDetails, setPaymentDetails] = useState(null);

  useEffect(() => {
    const sessionId = searchParams.get("session_id");
    if (sessionId) {
      pollPaymentStatus(sessionId);
    } else {
      setStatus("error");
    }
  }, [searchParams]);

  const pollPaymentStatus = async (sessionId, attempts = 0) => {
    const maxAttempts = 5;
    const pollInterval = 2000;

    if (attempts >= maxAttempts) {
      setStatus("error");
      toast.error("Payment verification timed out. Please check your email for confirmation.");
      return;
    }

    try {
      const response = await api.get(`/payments/status/${sessionId}`);
      const data = response.data;

      if (data.payment_status === "paid") {
        setStatus("success");
        setPaymentDetails(data);
        await checkAuth(); // Refresh user data
        toast.success("Payment successful!");
        return;
      } else if (data.status === "expired") {
        setStatus("error");
        toast.error("Payment session expired. Please try again.");
        return;
      }

      // Continue polling
      setTimeout(() => pollPaymentStatus(sessionId, attempts + 1), pollInterval);
    } catch (error) {
      console.error("Error checking payment status:", error);
      if (attempts < maxAttempts - 1) {
        setTimeout(() => pollPaymentStatus(sessionId, attempts + 1), pollInterval);
      } else {
        setStatus("error");
      }
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4" data-testid="payment-success-page">
      <Card className="max-w-md w-full">
        <CardContent className="pt-8 text-center">
          {status === "loading" && (
            <>
              <Loader2 className="w-16 h-16 mx-auto mb-4 text-primary animate-spin" />
              <h1 className="text-2xl font-bold mb-2">Verifying Payment...</h1>
              <p className="text-muted-foreground">
                Please wait while we confirm your payment.
              </p>
            </>
          )}

          {status === "success" && (
            <>
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-12 h-12 text-green-500" />
              </div>
              <h1 className="text-2xl font-bold mb-2">Payment Successful!</h1>
              <p className="text-muted-foreground mb-6">
                Thank you for upgrading! Your account has been upgraded successfully.
              </p>
              {paymentDetails && (
                <div className="bg-muted/50 rounded-lg p-4 mb-6 text-sm">
                  <div className="flex justify-between mb-2">
                    <span className="text-muted-foreground">Amount Paid:</span>
                    <span className="font-medium">${paymentDetails.amount} {paymentDetails.currency?.toUpperCase()}</span>
                  </div>
                </div>
              )}
              <div className="space-y-3">
                <Button onClick={() => navigate("/dashboard")} className="w-full gap-2">
                  Go to Dashboard <ArrowRight className="w-4 h-4" />
                </Button>
                <Button variant="outline" onClick={() => navigate("/resume/new")} className="w-full gap-2">
                  <Rocket className="w-4 h-4" /> Create New Resume
                </Button>
              </div>
            </>
          )}

          {status === "error" && (
            <>
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
                <span className="text-4xl">❌</span>
              </div>
              <h1 className="text-2xl font-bold mb-2">Payment Issue</h1>
              <p className="text-muted-foreground mb-6">
                We couldn't verify your payment. If you were charged, please contact support.
              </p>
              <div className="space-y-3">
                <Button onClick={() => navigate("/pricing")} className="w-full">
                  Try Again
                </Button>
                <Button variant="outline" onClick={() => navigate("/dashboard")} className="w-full">
                  Go to Dashboard
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentSuccessPage;
