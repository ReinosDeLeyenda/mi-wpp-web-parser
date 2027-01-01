window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_9360", {
  opcode: "OP_9360",
  guessedName: "CMSG_BF_MGR_QUEUE_EXIT_REQUEST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Battle Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_BF_MGR_QUEUE_EXIT_REQUEST [9360 / 0x2490] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
