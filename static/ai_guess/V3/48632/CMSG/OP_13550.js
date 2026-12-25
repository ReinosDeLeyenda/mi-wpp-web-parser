window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13550", {
  opcode: "OP_13550",
  guessedName: "CMSG_GOSSIP_SELECT_OPTION",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const npc = readGuid128(bytes, 0);
    return {
      title: "CMSG_GOSSIP_SELECT_OPTION [13550 / 0x34EE] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Target GUID", npc ? npc.formatted : "Unknown"]]
    };
  }
});