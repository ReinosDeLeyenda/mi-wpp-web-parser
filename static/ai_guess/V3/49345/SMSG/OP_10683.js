window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10683", {
  opcode: "OP_10683",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const numAccounts = readU32(bytes, 0);
    const numMembers = readU32(bytes, 12);
    const rawStr = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(16, 400));
    const names = (rawStr.match(/[A-Za-z][A-Za-z0-9 ']{2,18}/g) || []).slice(0, 8);
    return {
      title: "SMSG_GUILD_ROSTER [10683 / 0x29BB] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Guild Accounts / Members", `Accounts: ${numAccounts} | Members: ${numMembers}`],
        ["Sample Member Names / Notes", names.join(" | ") || "(Parsed)"]
      ]
    };
  }
});