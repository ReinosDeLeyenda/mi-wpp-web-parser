window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_30884", {
  opcode: "OP_30884",
  guessedName: "SMSG_VOICE_SESSION_LEAVE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Player GUID", fg_9.formatted]); off = fg_9.offset;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["Group GUID", fg_11.formatted]); off = fg_11.offset;
    return {
      title: "SMSG_VOICE_SESSION_LEAVE [30884 / 0x78A4] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
