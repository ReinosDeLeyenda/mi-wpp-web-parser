window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10266", {
  opcode: "OP_10266",
  parse(bytes) {
    if (bytes.length < 6) return null;
    const { readU32, readGuid128 } = window.WPP_AI_GUESS.helpers;
    const startOff = (bytes.length >= 24 && bytes[0] === 0 && bytes[1] === 0) ? 16 : 0;
    const g = readGuid128(bytes, startOff);
    if (!g) return null;
    const val = g.offset + 4 <= bytes.length ? readU32(bytes, g.offset) : 0;
    return {
      title: "SMSG_GUILD_MEMBER_DAILY_RESET [10266] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Object GUID (128-bit)", g.formatted],
        ["Extra Uint32 / Field", `${val} (0x${val.toString(16).toUpperCase()})`]
      ]
    };
  }
});