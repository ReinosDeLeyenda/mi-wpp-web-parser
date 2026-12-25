window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10254", {
  opcode: "OP_10254",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    if (bytes.length < 24) return null;
    const typeFlag = readU32(bytes, 0);
    const protoLen = readU32(bytes, 20);
    const asciiMatches = Array.from(bytes.slice(24))
      .map(b => (b >= 32 && b <= 126) ? String.fromCharCode(b) : " ")
      .join("")
      .match(/[A-Za-z0-9_# -]{4,}/g) || [];
    const tags = Array.from(new Set(asciiMatches.map(s => s.trim()).filter(s => s.length >= 4))).slice(0, 6);
    return {
      title: "SMSG_BNET_PRESENCE_PROTOBUF [10254 / 0x280E] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Header Type", `0x${typeFlag.toString(16).toUpperCase()}`],
        ["Protobuf Payload Length", `${protoLen} bytes`],
        ["Extracted BattleTags / Strings", tags.length ? tags.join(" | ") : "Binary Protobuf"]
      ]
    };
  }
});
