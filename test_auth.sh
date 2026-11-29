URL="https://tvexvggljiccakrtwsxi.supabase.co"
KEY="sb_publishable_W6SiXvNxQNU4aaGK-uAtow_0VJ6aFVg"

echo "=== 1. SUPABASE HANDSHAKE & HEALTH CHECK ==="
curl -s -w "\nHTTP Status: %{http_code}\n" "$URL/auth/v1/health" -H "apikey: $KEY"

echo -e "\n=== 2. REGISTER / VERIFY SUPER ADMIN (dadanoor@admin.com) ==="
curl -s -w "\nHTTP Status: %{http_code}\n" -X POST "$URL/auth/v1/signup" \
  -H "apikey: $KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"dadanoor@admin.com","password":"DadaNoorPin#1111","data":{"name":"DADA NOOR Super Administrator","role":"superadmin","pin":"1111"}}'

echo -e "\n=== 3. LOGIN & FETCH AUTH TOKEN FOR dadanoor@admin.com ==="
curl -s -w "\nHTTP Status: %{http_code}\n" -X POST "$URL/auth/v1/token?grant_type=password" \
  -H "apikey: $KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"dadanoor@admin.com","password":"DadaNoorPin#1111"}'
