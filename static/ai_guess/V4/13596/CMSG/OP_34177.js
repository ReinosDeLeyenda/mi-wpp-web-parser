window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_34177", {
  opcode: "OP_34177",
  guessedName: "CMSG_BF_MGR_QUEUE_EXIT_REQUEST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Battle Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_BF_MGR_QUEUE_EXIT_REQUEST [34177 / 0x8581] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
