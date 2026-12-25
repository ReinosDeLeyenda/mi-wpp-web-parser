window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10718", {
  opcode: "OP_10718",
  guessedName: "SMSG_GUILD_BANK_LIST",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readU32, bytesToBigInt64 } = window.WPP_AI_GUESS.helpers;
    const money = bytesToBigInt64(bytes, 0);
    const tab = readU32(bytes, 8);
    const withdrawals = readU32(bytes, 12);
    const numTabs = readU32(bytes, 16);
    const txt = new TextDecoder("latin1").decode(bytes.slice(0, 140));
    const tabNames = (txt.match(/[A-Za-z]{3,}/g) || new Array()).join(", ");
    return {
      title: "SMSG_GUILD_BANK_LIST [10718 / 0x29DE] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Guild Bank Money (copper)", `${money.toString()}`],
        ["Current Tab / Withdrawals", `Tab ${tab} | Remaining: ${withdrawals}`],
        ["Total Tabs", `${numTabs} (${tabNames || "Tabs"})`]
      ]
    };
  }
});