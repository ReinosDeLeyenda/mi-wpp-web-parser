window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_16438", {
  opcode: "OP_16438",
  guessedName: "CMSG_RECLAIM_CORPSE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Corpse GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_RECLAIM_CORPSE [16438 / 0x4036] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
