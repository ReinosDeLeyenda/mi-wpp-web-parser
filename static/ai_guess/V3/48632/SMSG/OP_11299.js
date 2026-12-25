window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11299", {
  opcode: "OP_11299",
  parse(bytes) {
    if (bytes.length < 9) return null;
    const { readU32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    const g1 = readPackedGuid128(bytes, 0); if (!g1) return null;
    const rem = bytes.length - g1.offset;
    const extra = rem >= 4 ? readU32(bytes, g1.offset) : (rem >= 2 ? (bytes[g1.offset] | (bytes[g1.offset + 1] << 8)) : 0);
    return {
      title: "SMSG_PLAYER_STATE_ACK [11299] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Entity GUID (128-bit)", g1.formatted],
        ["Payload Value", `${extra} (0x${extra.toString(16).toUpperCase()})`]
      ]
    };
  }
});