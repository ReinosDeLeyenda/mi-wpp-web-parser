window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_35035", {
  opcode: "OP_35035",
  guessedName: "CMSG_RECLAIM_CORPSE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Corpse GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_RECLAIM_CORPSE [35035 / 0x88DB] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
