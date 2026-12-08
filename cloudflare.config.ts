import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		// Terraform owns custom domains and DNS and binds them to this Worker name.
		name: "website",
		compatibilityDate: "2026-11-16",
		workersDev: true,
		previewUrls: false,
		assets: {
			htmlHandling: "auto-trailing-slash",
			notFoundHandling: "404-page",
		},
	},
});
