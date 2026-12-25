window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10510", {
  opcode: "OP_10510",
  parse(bytes) {
    if (bytes.length < 17) return null;
    const { readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const npc = readPackedGuid128(bytes, 0);
    const txt = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(17)).replace(/[\x00-\x1F]+/g, " ").trim();
    return {
      title: "SMSG_GOSSIP_MESSAGE [10510 / 0x290E] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["NPC GUID", npc ? npc.formatted : "Unknown"],
        ["Gossip Text", txt || "(Empty / Menu Only)"]
      ]
    };
  }
});