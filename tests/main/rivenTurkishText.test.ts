import { afterEach, describe, expect, it } from "vitest";

import { translateTurkishRivenText } from "../../config/shared/turkishRivenText";
import { parseRivenStats } from "../../ipc/overlay/rivenScanText";
import { setGameLocale } from "../../services/gameLocale";

function summary(text: string): string[] {
  return parseRivenStats(text).map(
    (stat) =>
      `${stat.positive ? "+" : "-"}${stat.value === null ? "null" : stat.value} ${stat.name}${
        stat.multiplier ? " x" : ""
      }`,
  );
}

describe("Turkish riven card text", () => {
  afterEach(() => {
    setGameLocale("en");
  });

  it("moves the leading percent behind the value", () => {
    expect(translateTurkishRivenText("+%95,4 Kritik Şans")).toBe("+95,4% Critical Chance");
    expect(translateTurkishRivenText("%+95,4 Kritik Şans")).toBe("+95,4% Critical Chance");
    expect(translateTurkishRivenText("%44,3 Hasar")).toBe("44,3% Damage");
    expect(translateTurkishRivenText("+4,5sn Kombo Süresi")).toBe("+4,5 Combo Duration");
  });

  it("maps every stat family to the English vocabulary", () => {
    expect(translateTurkishRivenText("Grineer'a +55,2% Hasar verir")).toBe(
      "Damage to Grineer +55,2%",
    );
    expect(
      translateTurkishRivenText("Kayarak yapılan saldırılar %+95,4 Kritik Şansı birikir"),
    ).toBe("+95,4% Critical Chance for Slide Attack");
    expect(translateTurkishRivenText("+%30,2 Çoklu Atış")).toBe("+30,2% Multishot");
    expect(translateTurkishRivenText("+%68,9 Kritik Şans")).toBe("+68,9% Critical Chance");
    expect(translateTurkishRivenText("+%58,2 Yakın Dövüş Hasarı")).toBe("+58,2% Melee Damage");
    expect(translateTurkishRivenText("-%33,3 Şarjör Kapasitesi")).toBe("-33,3% Magazine Capacity");
  });

  it("parses Turkish cards for every percent placement", () => {
    setGameLocale("tr");
    expect(summary("+%95,4 Kritik Şans")).toEqual(["+95.4 Critical Chance"]);
    expect(summary("%+95,4 Kritik Şans")).toEqual(["+95.4 Critical Chance"]);
    expect(summary("+95,4% Kritik Şans")).toEqual(["+95.4 Critical Chance"]);
    expect(summary("+95,4%Kritik Şans")).toEqual(["+95.4 Critical Chance"]);
    expect(summary("-%44,3 Hasar")).toEqual(["-44.3 Damage"]);
    expect(summary("%44,3 Hasar")).toEqual(["+44.3 Damage"]);
  });

  it("parses a full Turkish riven card", () => {
    setGameLocale("tr");
    expect(summary("Riven Mod\n+%95,4 Kritik Şans\n-%44,3 Hasar\n+%30,2 Çoklu Atış")).toEqual([
      "+95.4 Critical Chance",
      "-44.3 Damage",
      "+30.2 Multishot",
    ]);
    expect(summary("+4,5sn Kombo Süresi")).toEqual(["+4.5 Combo Duration"]);
    expect(summary("Grineer'a +55,2% Hasar verir")).toEqual(["+55.2 Damage to Grineer"]);
    expect(summary("Kayarak yapılan saldırılar %+95,4 Kritik Şansı birikir")).toEqual([
      "+95.4 Critical Chance for Slide Attack",
    ]);
    expect(summary("+%58,2 Yakın Dövüş Hasarı\n+%33,4 Saldırı Hızı\n+%20,5 Menzil")).toEqual([
      "+58.2 Melee Damage",
      "+33.4 Attack Speed",
      "+20.5 Range",
    ]);
    expect(summary("+%52,1 Doldurma Hızı\n-%33,3 Şarjör Kapasitesi")).toEqual([
      "+52.1 Reload Speed",
      "-33.3 Magazine Capacity",
    ]);
  });

  it("survives the slips the live OCR made on a Turkish riven card", () => {
    // Real lines from the game3090 log: PaddleOCR drops diacritics and reads
    // the dotless i as l, and "Grineer'a" came back as "Glneer'a".
    expect(translateTurkishRivenText("%+112,9 Coklu Atis")).toBe("+112,9% Multishot");
    expect(translateTurkishRivenText("%+55,1 Sarjor Kapasitesi")).toBe("+55,1% Magazine Capacity");
    expect(translateTurkishRivenText("Glneer'a x1,53 Hasar")).toBe("Damage to Grineer x1,53");
    expect(translateTurkishRivenText("0+111,4% statu sansl")).toBe("0+111,4% Status Chance");
    expect(translateTurkishRivenText("a Corpus'a x1,42 Hasar\nverir")).toBe(
      "a Damage to Corpus x1,42\nverir",
    );

    setGameLocale("tr");
    expect(summary("%+112,9 Coklu Atis\n%+111,4 Statu Sansi")).toEqual([
      "+112.9 Multishot",
      "+111.4 Status Chance",
    ]);
    expect(summary("0+111,4% statu sansl")).toEqual(["+111.4 Status Chance"]);
    expect(summary("Glneer'a x1,53 Hasar")).toEqual(["+1.53 Damage to Grineer x"]);
    expect(summary("a Corpus'a x1,42 Hasar\nverir")).toEqual(["+1.42 Damage to Corpus x"]);
  });

  it("leaves English text alone", () => {
    setGameLocale("en");
    expect(summary("+48.3% Critical Chance")).toEqual(["+48.3 Critical Chance"]);
  });
});
