import { describe, expect, it } from "vitest";
import i18n from "@/i18n";

describe("i18n translations", () => {
  it("resolves keys instead of returning raw key names", () => {
    expect(i18n.t("nav.home")).toBe("Home");
    expect(i18n.t("dash.balance")).toBe("USDC balance");
    expect(i18n.t("pay.confirm")).toBe("Confirm & pay");
  });

  it("translates when the language changes", async () => {
    await i18n.changeLanguage("es");
    expect(i18n.t("nav.home")).toBe("Inicio");
    expect(i18n.t("pay.confirm")).toBe("Confirmar y pagar");
    await i18n.changeLanguage("en");
  });
});
