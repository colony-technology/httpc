# Private provider installation

Run npm run demo on a workstation, or npm run accept for the automated real socket journey. The fixture creates its own disposable keys. Never reuse them in a service deployment.

For a private pilot, provision separate ingress and gateway hosts or network namespaces. Generate each TLS key on its own host; configure independently trusted certificates with the correct hostnames. Generate distinct Ed25519 approval keys on separate authority devices. Put only their public keys into the trust file. Generate the receipt signing key on the gateway and distribute only its public key to the client and authorities.

The JSON schemas can be inspected with deploy/init-demo.mjs. It emits:
- trust.json: audience, receiver, epoch, quorum, authorities, receipt_public_key, limits;
- gateway.json: bind, port, key, cert, receipt_key, replay_dir, trust;
- relay.json: bind, port, key, cert, gateway_host, gateway_port, route;
- client.json: relay_host, relay_port, relay_name, relay_ca, gateway_name, gateway_ca, route.

Use mode 0600 for private keys and mode 0700 for replay storage. Grant only gateway access to the replay directory. Keep an authenticated distribution channel for trust snapshots. Keep receipt keys and authority private keys separate. Bind the gateway on a private network reachable only from the ingress; firewall all other inbound paths. Bind the relay on the approved private interface. Add provider access controls before exposure. Use a fixed gateway address and a bounded, managed replay volume.

Start:

    node bin/httpc.mjs gateway /run/httpc/gateway.json
    node bin/httpc.mjs relay /run/httpc/relay.json

Client and independent authority workflow:

    httpc prepare trust.json program.json request.json
    httpc approve trust.json request.json north north.key north.json
    httpc approve trust.json request.json south south.key south.json
    httpc assemble request.json authorized.json north.json south.json
    httpc submit client.json authorized.json receipt.json
    httpc verify trust.json authorized.json receipt.json

Install the CLI from the private checkout with npm link, or use node bin/httpc.mjs for every command. The CLI writes new files only. Transfer the exact request to each independent authority through the operator's authorized channel and return only the approval JSON, never a private key.

Container template: build Dockerfile once, run gateway and relay with their own read-only configuration mounts and a writable gateway-only replay mount. Do not copy keys into the image. The container template is supplied for private pilot integration; the recorded acceptance journey uses native Node processes on loopback, not containers.

Rollback: stop both services, retain the replay volume, revoke the affected authority epoch, restore the prior trust snapshot only for receipt verification. No website, package registry or public worker deploy is performed by this pack.

CI: deploy/ci/accept.yml is the private GitHub Actions workflow template. The installed GitHub credential permits repository updates but does not have workflow scope. An authorized workflow maintainer can place it at .github/workflows/accept.yml to activate CI. The local acceptance receipt is independent of that activation.
