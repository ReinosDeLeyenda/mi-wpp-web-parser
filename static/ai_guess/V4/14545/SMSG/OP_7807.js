window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_7807", {
  opcode: "OP_7807",
  guessedName: "SMSG_OFFER_PETITION_ERROR",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Petition GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "SMSG_OFFER_PETITION_ERROR [7807 / 0x1E7F] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
