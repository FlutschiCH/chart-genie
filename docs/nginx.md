# Nginx Split-Routing Architecture for Railway

## The Concept
Stop routing 100+ Vite asset requests through Python (`preview.py`). Instead, put **Nginx** in front of your app to act as a traffic cop:
*   **HTML & Auth:** Nginx ➔ Flask (Port 8051)
*   **Assets & WebSockets (.tsx, .css, HMR):** Nginx ➔ Node/Vite (Port 5173)

## Railway Architecture (Microservices)
Instead of one massive container, split into three Railway services:
1.  **Nginx Proxy** (Public domain)
2.  **Flask Backend** (Private domain: `flask-backend.railway.internal:8051`)
3.  **Vite Bridge** (Private domain: `vite-bridge.railway.internal:5173`)

## 1. The Nginx Config (`nginx.conf`)
```nginx
server {
    listen 80;

    # 1. Auth & HTML -> Flask
    location ~ ^/preview/(?<user_id>[^/]+)/(?<project_id>[^/]+)/?(.*\.html|)$ {
        proxy_pass http://flask-backend.railway.internal:8051;
        proxy_set_header Host $host;
    }

    # 2. Assets -> Vite (Node.js)
    location ~ ^/preview/(?<user_id>[^/]+)/(?<project_id>[^/]+)/(.*\.(js|ts|tsx|jsx|css|png|jpg|svg|json|map))$ {
        rewrite ^/preview/[^/]+/(?<pid>[^/]+)/(.*)$ /project/$pid/$2 break;
        proxy_pass http://vite-bridge.railway.internal:5173;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }

    # 3. Vite Internal & WebSockets -> Vite
    location ~ ^/(@vite|@fs|@id|node_modules|__vite_ping) {
        proxy_pass http://vite-bridge.railway.internal:5173;
    }
    location /ws {
        proxy_pass http://vite-bridge.railway.internal:5173;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
    }
}
```

## 2. The Nginx Dockerfile
Create a new GitHub repo with just the `nginx.conf` and this `Dockerfile`, then deploy it to Railway as your public-facing service:
```dockerfile
FROM nginx:alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

## 3. The Python Cleanup
Once Nginx is handling the routing, you can delete the massive `vite_session.get(...)` proxy loop in `preview.py`. Flask only needs to verify auth, prepare the folder, and return the injected `index.html`.