window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_55875", {
  opcode: "OP_55875",
  guessedName: "SMSG_MEETINGSTONE_COMPLETE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Guid", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "SMSG_MEETINGSTONE_COMPLETE [55875 / 0xDA43] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
