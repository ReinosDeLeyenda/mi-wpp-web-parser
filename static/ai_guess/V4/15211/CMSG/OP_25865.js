window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_25865", {
  opcode: "OP_25865",
  guessedName: "CMSG_REPORT_PVP_PLAYER_AFK",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Offender", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_REPORT_PVP_PLAYER_AFK [25865 / 0x6509] (V4 / Build 15211 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
