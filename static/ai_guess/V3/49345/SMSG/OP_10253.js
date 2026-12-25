window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10253", {
  opcode: "OP_10253",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const flags = readU32(bytes, 4);
    const payloadSize = readU32(bytes, 16);
    const rawStr = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(20));
    const tags = (rawStr.match(/[A-Za-z0-9_#.-]{4,}/g) || []).slice(0, 6);
    return {
      title: "SMSG_BATTLENET_NOTIFICATION [10253 / 0x280D] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Header Flags", `0x${flags.toString(16).toUpperCase()}`],
        ["Protobuf Size", `${payloadSize} bytes`],
        ["Detected BNet Keys / Tags", tags.join(" | ") || "(Compressed / Binary Protobuf)"]
      ]
    };
  }
});