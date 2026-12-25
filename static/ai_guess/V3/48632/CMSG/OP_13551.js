window.WPP_AI_GUESS.register("V3", "48632", "CMSG", "OP_13551", {
  opcode: "OP_13551",
  guessedName: "CMSG_GOSSIP_HELLO",
  parse(bytes) {
    if (bytes.length < 10) return null;
    const { readGuid128 } = window.WPP_AI_GUESS.helpers;
    const npc = readGuid128(bytes, 0);
    return {
      title: "CMSG_GOSSIP_HELLO [13551 / 0x34EF] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Target GUID", npc ? npc.formatted : "Unknown"]]
    };
  }
});