window.WPP_AI_GUESS.register("V5", "17898", "CMSG", "OP_1628", {
  opcode: "OP_1628",
  guessedName: "CMSG_RECLAIM_CORPSE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Corpse GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_RECLAIM_CORPSE [1628 / 0x065C] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
