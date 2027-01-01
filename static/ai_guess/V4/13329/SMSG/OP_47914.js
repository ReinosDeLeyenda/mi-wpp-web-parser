window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_47914", {
  opcode: "OP_47914",
  guessedName: "SMSG_OFFER_PETITION_ERROR",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Petition GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "SMSG_OFFER_PETITION_ERROR [47914 / 0xBB2A] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
