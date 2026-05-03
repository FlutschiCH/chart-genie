import React, { useEffect, useRef, memo } from 'react';

declare global {
  namespace TradingView {
    interface WidgetConstructor {
      new (options: any): any;
    }
    const widget: WidgetConstructor;
  }
}

interface TradingViewWidgetProps {
  symbol?: string;
  interval?: string;
  theme?: 'light' | 'dark';
  width?: string | number;
  height?: string | number;
}

const TradingViewWidget = memo(
  ({ symbol = 'BINANCE:BTCUSD', interval = '5', theme = 'dark', width = '100%', height = '100%' }: TradingViewWidgetProps) => {
    const container = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (container.current) {
        // Clear any existing widgets to prevent duplicates on prop changes
        container.current.innerHTML = '<div class="tradingview-widget-container__widget"></div>';

        const script = document.createElement('script');
        script.src = 'https://s3.tradingview.com/tv.js';
        script.type = 'text/javascript';
        script.async = true;
        script.onload = () => {
          if (typeof TradingView !== 'undefined' && TradingView.widget) {
            const widgetDiv = container.current?.querySelector('.tradingview-widget-container__widget') as HTMLDivElement;
            const uniqueId = `tradingview_chart_${Math.random().toString(36).substring(2, 9)}`;
            widgetDiv.id = uniqueId;

            new TradingView.widget({
              autosize: true,
              symbol: symbol,
              interval: interval,
              timezone: 'Etc/UTC',
              theme: theme,
              style: '1',
              locale: 'en',
              enable_publishing: false,
              container_id: uniqueId, // Use the dynamically generated unique ID
            });
          }
        };

        container.current.appendChild(script);
      }
    }, [symbol, interval, theme]); // Re-run effect if these props change

    return (
      <div
        className="tradingview-widget-container"
        ref={container}
        style={{ width, height }}
      >
        <div className="tradingview-widget-container__widget"></div>
      </div>
    );
  }
);

export default TradingViewWidget;