window.WPP_AI_GUESS.register("V3", "49345", "CMSG", "OP_12912", {
  opcode: "OP_12912",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const creatureId = readU32(bytes, 0);
    return {
      title: "CMSG_QUERY_CREATURE [12912 / 0x3270] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Creature Entry ID", `${creatureId} (0x${creatureId.toString(16).toUpperCase()})`]]
    };
  }
});