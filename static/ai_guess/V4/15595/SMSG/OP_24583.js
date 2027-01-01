window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_24583", {
  opcode: "OP_24583",
  guessedName: "SMSG_PET_NAME_INVALID",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Result", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_PET_NAME_INVALID [24583 / 0x6007] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
