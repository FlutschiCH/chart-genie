import React from "react";
import { motion } from "framer-motion";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import TradingViewWidget from "@/components/TradingViewWidget";

export const ChartGeniePage = () => {
  const [prompt, setPrompt] = React.useState("");

    const handleGenerateChart = () => {
    // In a real application, this would call a backend API to generate the chart
    // For now, we'll just log the prompt or handle it later.
    console.log("Generate chart for prompt:", prompt);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col lg:flex-row gap-8 min-h-[calc(100vh-160px)] py-8"
    >
      {/* Left Pane: Prompt Engine */}
      <Card className="w-full lg:w-1/3 flex flex-col p-6 shadow-lg border border-border rounded-xl bg-card">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-foreground">Chart Prompt Engine</CardTitle>
        </CardHeader>
        <CardContent className="flex-grow flex flex-col space-y-4">
          <Textarea
            placeholder="Describe the chart you want to generate (e.g., 'AAPL stock chart with MACD and RSI indicators for the last 6 months')"
            className="flex-grow min-h-[150px] text-lg p-4 bg-input border-border focus-visible:ring-ring focus-visible:ring-offset-background resize-none"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <Button
            onClick={handleGenerateChart}
            className="w-full py-3 text-lg font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Generate Chart
          </Button>
        </CardContent>
      </Card>

      {/* Right Pane: TradingView Chart */}
      <Card className="w-full lg:w-2/3 flex flex-col p-4 shadow-lg border border-border rounded-xl bg-card overflow-hidden">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-foreground">TradingView Chart</CardTitle>
        </CardHeader>
                <CardContent className="flex-grow flex h-full p-0">
                    <TradingViewWidget symbol="BINANCE:BTCUSD" interval="5" />
        </CardContent>
      </Card>
    </motion.div>
  );
};