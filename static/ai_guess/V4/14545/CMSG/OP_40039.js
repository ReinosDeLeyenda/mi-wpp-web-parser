window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_40039", {
  opcode: "OP_40039",
  guessedName: "CMSG_TURN_IN_PETITION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Petition GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_TURN_IN_PETITION [40039 / 0x9C67] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
