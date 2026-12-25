window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_GUILD_ROSTER", {
  opcode: "SMSG_GUILD_ROSTER",
  parse(bytes) {
    if (bytes.length < 16) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const memberCount = readU32(bytes, 12);
    const asciiNames = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(16)).match(/[A-Za-zÀ-ÿ]{3,16}/g) || [];
    const sample = Array.from(new Set(asciiNames)).slice(0, 10).join(", ");
    return {
      title: "SMSG_GUILD_ROSTER [0x0BEA] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Guild Members Count", `${memberCount}`],
        ["Roster Size", `${bytes.length} bytes`],
        ["Sample Strings / Names", sample || "(Bitpacked Roster)"]
      ]
    };
  }
});