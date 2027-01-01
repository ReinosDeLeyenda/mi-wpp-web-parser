window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_59332", {
  opcode: "OP_59332",
  guessedName: "SMSG_MEETINGSTONE_IN_PROGRESS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_MEETINGSTONE_IN_PROGRESS [59332 / 0xE7C4] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
