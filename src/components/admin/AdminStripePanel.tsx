import { useState, useEffect, useCallback } from "react";
import { useApiConfig } from "@/lib/api-config";
import {
  Loader2, RefreshCw, CreditCard, TrendingUp, DollarSign, Users,
  AlertCircle, Calendar, ArrowUpRight, ArrowDownRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell,
} from "@/components/ui/table";

interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  created: number;
  customer_email?: string;
  description?: string;
}

interface StripeSummary {
  total_revenue: number;
  monthly_revenue: number;
  total_payments: number;
  monthly_payments: number;
  active_customers: number;
  currency: string;
}

const statusVariant = (status: string) => {
  switch (status) {
    case "succeeded": return "default" as const;
    case "pending": case "processing": return "secondary" as const;
    case "failed": return "destructive" as const;
    case "refunded": return "outline" as const;
    default: return "secondary" as const;
  }
};

const formatCurrency = (amount: number, currency = "usd") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);

const formatDate = (ts: number) =>
  new Date(ts * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const AdminStripePanel = () => {
  const { apiBase } = useApiConfig();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState<StripeSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [paymentsRes, summaryRes] = await Promise.all([
        fetch(`${apiBase}/stripe/payments`, { credentials: "include" }),
        fetch(`${apiBase}/stripe/summary`, { credentials: "include" }),
      ]);

      if (!paymentsRes.ok) throw new Error("Failed to fetch payments");
      const paymentsData = await paymentsRes.json();
      setPayments(Array.isArray(paymentsData) ? paymentsData : paymentsData.payments || []);

      if (summaryRes.ok) {
        const summaryData = await summaryRes.json();
        setSummary(summaryData);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [apiBase]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const currency = summary?.currency || "usd";

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center">
            <CreditCard className="w-4.5 h-4.5 text-primary" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">Stripe Overview</h2>
        </div>
        <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          <span className="ml-2">Refresh</span>
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-destructive text-sm p-3 rounded-lg bg-destructive/10 border border-destructive/20">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Monthly Revenue</CardTitle>
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-8 w-24" /> : (
              <div className="text-2xl font-bold">
                {summary ? formatCurrency(summary.monthly_revenue, currency) : "—"}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
            <DollarSign className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-8 w-24" /> : (
              <div className="text-2xl font-bold">
                {summary ? formatCurrency(summary.total_revenue, currency) : "—"}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Monthly Payments</CardTitle>
            <CreditCard className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-8 w-24" /> : (
              <div className="text-2xl font-bold">
                {summary?.monthly_payments ?? "—"}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Customers</CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-8 w-24" /> : (
              <div className="text-2xl font-bold">
                {summary?.active_customers ?? "—"}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payments Table */}
      <Tabs defaultValue="recent" className="space-y-4">
        <TabsList>
          <TabsTrigger value="recent">Recent Payments</TabsTrigger>
          <TabsTrigger value="all">All Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="recent">
          <PaymentsTable payments={payments.slice(0, 20)} loading={loading} />
        </TabsContent>
        <TabsContent value="all">
          <PaymentsTable payments={payments} loading={loading} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

const PaymentsTable = ({ payments, loading }: { payments: Payment[]; loading: boolean }) => {
  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card/30 p-6 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
      </div>
    );
  }

  if (payments.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card/30 p-12 text-center">
        <CreditCard className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
        <p className="text-sm text-muted-foreground">No payments found.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card/30 overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">ID</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payments.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  {formatDate(p.created)}
                </div>
              </TableCell>
              <TableCell className="text-sm">
                {p.customer_email || <span className="text-muted-foreground">—</span>}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                {p.description || "—"}
              </TableCell>
              <TableCell className="font-mono text-sm font-medium">
                {formatCurrency(p.amount, p.currency)}
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant(p.status)} className="text-xs capitalize">
                  {p.status}
                </Badge>
              </TableCell>
              <TableCell className="text-right font-mono text-xs text-muted-foreground">
                {p.id.slice(0, 20)}…
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default AdminStripePanel;
