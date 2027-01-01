window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_28194", {
  opcode: "OP_28194",
  guessedName: "CMSG_REPORT_PVP_PLAYER_AFK",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Offender", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_REPORT_PVP_PLAYER_AFK [28194 / 0x6E22] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
