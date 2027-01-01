window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_11573", {
  opcode: "OP_11573",
  guessedName: "SMSG_MEETINGSTONE_IN_PROGRESS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_MEETINGSTONE_IN_PROGRESS [11573 / 0x2D35] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
