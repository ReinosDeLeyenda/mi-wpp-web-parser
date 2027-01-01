window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_11432", {
  opcode: "OP_11432",
  guessedName: "CMSG_PETITION_SHOW_SIGNATURES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Petition GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_PETITION_SHOW_SIGNATURES [11432 / 0x2CA8] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
