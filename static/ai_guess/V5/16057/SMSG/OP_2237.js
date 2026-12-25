window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2237", {
  opcode: "OP_2237",
  guessedName: "SMSG_INSTANCE_RESET",
  parse(bytes) {
    if (bytes.length < 4) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const mapId = readU32(bytes, 0);
    return {
      title: "SMSG_INSTANCE_RESET [2237 / 0x08BD] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Map / Instance ID", `${mapId}`]]
    };
  }
});