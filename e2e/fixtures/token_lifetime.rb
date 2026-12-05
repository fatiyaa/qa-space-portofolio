# Emits the JWT lifetime produced when TOKEN_EXPIRATION_TIME is set in the
# process environment. Used to prove whether the configured override wins over
# the committed application.yml value.
token = JsonWebToken.encode(user_id: 1, role: 'admin', scheme: 'test-corp')
payload = JsonWebToken.decode_without_verification(token)
now = Time.current.to_i

puts "E2E_TOKEN_EXP_MINUS_NOW=#{payload[:exp].to_i - now}"
puts "E2E_TOKEN_IAT=#{payload[:iat].inspect}"
