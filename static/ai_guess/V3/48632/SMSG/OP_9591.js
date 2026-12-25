window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9591", {
  opcode: "OP_9591",
  guessedName: "SMSG_COMPRESSED_PACKET",
  parse(bytes) {
    if (bytes.length < 8) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const uncompSize = readU32(bytes, 0);
    const compSize = readU32(bytes, 4);
    return {
      title: "SMSG_COMPRESSED_PACKET [9591 / 0x2577] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Uncompressed Size", `${uncompSize} bytes`],
        ["Compressed / Header Val", `${compSize}`],
        ["Total Frame Length", `${bytes.length} bytes`]
      ]
    };
  }
});