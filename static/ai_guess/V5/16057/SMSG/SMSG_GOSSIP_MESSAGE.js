window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_GOSSIP_MESSAGE", {
  opcode: "SMSG_GOSSIP_MESSAGE",
  parse(bytes) {
    if (bytes.length < 24) return null;
    const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const g = readFullGuid(bytes, 0);
    const menuId = readU32(bytes, 8);
    const faction = readU32(bytes, 12);
    const textId = readU32(bytes, 16);
    const optCount = readU32(bytes, 20);
    const fU32 = readU32(bytes, bytes.length - 4);
    const texts = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(24, bytes.length - 4)).match(/[\x20-\x7E]{4,}/g) || [];
    return {
      title: "SMSG_GOSSIP_MESSAGE [0x0DE4] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["NPC GUID", g ? g.formatted : "Unknown"],
        ["Menu ID / Text ID", `${menuId} / ${textId} (Faction: ${faction})`],
        ["Options Count", `${optCount}`],
        ["Option Texts", texts.join(" | ") || "None"],
        ["Trailing Footer (Uint32)", `${fU32} (0x${fU32.toString(16).toUpperCase().padStart(8, "0")})`]
      ]
    };
  }
});